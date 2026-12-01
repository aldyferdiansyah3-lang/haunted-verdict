/**
 * Endpoint tests — api/votes.js (audit fixes 1 + 3, 1 Dec)
 *
 * Runs against the in-memory store: the test environment has no
 * KV_REST_API_* / UPSTASH_* env vars, so `store` must report "memory".
 * Each test uses its own IPs and dilemma IDs because the module keeps
 * its tally/dedup state at module scope (like a warm serverless
 * instance).
 */

import { describe, it, expect } from 'vitest'
import handler from './votes.js'

function mockRes() {
  return {
    statusCode: 0,
    body: null,
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v
    },
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.body = payload
      return this
    },
  }
}

function getReq(id, ip) {
  return {
    method: 'GET',
    query: { id },
    headers: { 'x-forwarded-for': ip },
  }
}

function postReq(id, choice, ip) {
  return {
    method: 'POST',
    query: {},
    body: { id, choice },
    headers: { 'x-forwarded-for': ip },
  }
}

describe('GET /api/votes', () => {
  it('rejects an unknown dilemma id with 400', async () => {
    const res = mockRes()
    await handler(getReq('hv-999', '10.0.0.1'), res)
    expect(res.statusCode).toBe(400)
  })

  it('returns the aggregate WITH the active store named (fix 1)', async () => {
    const res = mockRes()
    await handler(getReq('hv-041', '10.0.0.2'), res)
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ votesA: 0, votesB: 0, store: 'memory' })
  })
})

describe('POST /api/votes — dedup (fix 3)', () => {
  it('counts a first vote and reports counted: true + store', async () => {
    const res = mockRes()
    await handler(postReq('hv-042', 'A', '10.0.1.1'), res)
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({
      votesA: 1,
      votesB: 0,
      store: 'memory',
      counted: true,
    })
  })

  it('does NOT count a second vote from the same IP for the same dilemma', async () => {
    const first = mockRes()
    await handler(postReq('hv-043', 'B', '10.0.2.1'), first)
    expect(first.body.counted).toBe(true)

    const second = mockRes()
    await handler(postReq('hv-043', 'B', '10.0.2.1'), second)
    expect(second.statusCode).toBe(200)
    expect(second.body.counted).toBe(false)
    // Aggregate unchanged by the duplicate.
    expect(second.body.votesA).toBe(0)
    expect(second.body.votesB).toBe(1)
  })

  it('the same IP may still vote on a DIFFERENT dilemma', async () => {
    const res = mockRes()
    await handler(postReq('hv-044', 'A', '10.0.2.1'), res)
    expect(res.body.counted).toBe(true)
    expect(res.body.votesA).toBe(1)
  })

  it('a different IP voting the same dilemma counts normally', async () => {
    const res = mockRes()
    await handler(postReq('hv-043', 'A', '10.0.3.9'), res)
    expect(res.body.counted).toBe(true)
    expect(res.body.votesA).toBe(1)
    expect(res.body.votesB).toBe(1)
  })

  it('rejects an invalid choice with 400', async () => {
    const res = mockRes()
    await handler(postReq('hv-045', 'C', '10.0.4.1'), res)
    expect(res.statusCode).toBe(400)
  })

  it('rejects an unknown dilemma id with 400', async () => {
    const res = mockRes()
    await handler(postReq('nope', 'A', '10.0.4.2'), res)
    expect(res.statusCode).toBe(400)
  })
})
