/**
 * Haunted Verdict — thin votes endpoint (Requirement 11.3)
 *
 * GET  /api/votes?id=hv-001        → { votesA, votesB, store }  (real aggregate)
 * POST /api/votes { id, choice }   → records one anonymous vote, returns
 *                                    the updated aggregate + store + counted.
 *
 * `store` names the active storage adapter — "redis" when the Upstash
 * REST env vars are configured, "memory" for the ephemeral per-instance
 * tally — so the write-up's storage claims are verifiable from the
 * response itself instead of taken on faith.
 *
 * Zero-auth by design (the game has no accounts). Defences are validation
 * and rate limiting, not identity:
 *   - dilemma id must be one of the 50 bank IDs below;
 *   - choice must be "A" or "B";
 *   - best-effort per-IP rate limit (in-memory, per warm instance);
 *   - optional shared write token: if VOTES_WRITE_TOKEN is set in the
 *     environment, POSTs must carry it in the `x-votes-token` header.
 *
 * Storage: Upstash Redis over its REST API when KV_REST_API_URL /
 * KV_REST_API_TOKEN (or the UPSTASH_REDIS_REST_* pair) are configured —
 * secrets live ONLY in Vercel env vars, never in this repo. Without a
 * configured store the endpoint keeps an ephemeral in-memory tally: still
 * honest on a warm instance, and every client degrades to its local
 * Semantic Prior whenever this endpoint is unreachable (Requirement 11.5).
 *
 * Dedup (audit fix, 1 Dec): one vote per (IP, dilemma) per 24 h. On
 * Redis the claim is an atomic SET NX EX; in memory it is a per-instance
 * map with the same semantics. A repeat vote is NOT counted again — the
 * response carries counted: false plus the unchanged aggregate. This is
 * what makes the client's small prior weight (10 pseudo-votes) safe:
 * nobody can inflate the aggregate by voting repeatedly.
 */

import { createHash } from 'node:crypto'

const BANK_IDS = new Set(
  Array.from({ length: 50 }, (_, i) => `hv-${String(i + 1).padStart(3, '0')}`),
)

// ---------------------------------------------------------------------------
// Storage adapters
// ---------------------------------------------------------------------------

const memory = new Map() // id -> { votesA, votesB }

const storeUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || ''
const storeToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ''
const useRestStore = Boolean(storeUrl && storeToken)

/** Public name of the active store, reported in every aggregate response. */
const storeKind = useRestStore ? 'redis' : 'memory'

async function restCommand(command) {
  const res = await fetch(storeUrl, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${storeToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(command),
  })
  if (!res.ok) throw new Error(`store HTTP ${res.status}`)
  const data = await res.json()
  if (data.error) throw new Error(`store: ${data.error}`)
  return data.result
}

async function getAggregate(id) {
  if (!useRestStore) {
    const cur = memory.get(id)
    return cur ? { ...cur } : { votesA: 0, votesB: 0 }
  }
  const flat = await restCommand(['HGETALL', `hv:votes:${id}`])
  let votesA = 0
  let votesB = 0
  if (Array.isArray(flat)) {
    for (let i = 0; i + 1 < flat.length; i += 2) {
      if (flat[i] === 'a') votesA = parseInt(flat[i + 1], 10) || 0
      if (flat[i] === 'b') votesB = parseInt(flat[i + 1], 10) || 0
    }
  }
  return { votesA, votesB }
}

async function addVote(id, choice) {
  if (!useRestStore) {
    const cur = memory.get(id) || { votesA: 0, votesB: 0 }
    if (choice === 'A') cur.votesA += 1
    else cur.votesB += 1
    memory.set(id, cur)
    return { ...cur }
  }
  await restCommand(['HINCRBY', `hv:votes:${id}`, choice === 'A' ? 'a' : 'b', 1])
  return getAggregate(id)
}

// ---------------------------------------------------------------------------
// Best-effort per-IP rate limiting (per warm instance)
// ---------------------------------------------------------------------------

const hits = new Map() // ip -> number[] (timestamps, ms)
const WINDOW_MS = 60_000
const MAX_READS_PER_MIN = 60
const MAX_WRITES_PER_MIN = 10

function rateLimited(ip, isWrite) {
  const now = Date.now()
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  arr.push(now)
  hits.set(ip, arr)
  const limit = isWrite ? MAX_WRITES_PER_MIN : MAX_READS_PER_MIN
  return arr.length > limit
}

// ---------------------------------------------------------------------------
// One vote per (IP, dilemma) per day — server-side dedup
// ---------------------------------------------------------------------------

const DEDUP_TTL_S = 86_400 // 24 h
const votedMemory = new Map() // dedup key -> expiry (ms epoch)

function dedupKey(id, ip) {
  const ipHash = createHash('sha256').update(ip).digest('hex').slice(0, 32)
  return `hv:voted:${id}:${ipHash}`
}

/**
 * Claims this (IP, dilemma) pair's one daily vote. Returns true when the
 * vote may be counted; false when this pair already voted today.
 * Redis: SET NX EX is atomic. Memory: per-instance best effort, same
 * semantics on a warm instance.
 */
async function claimVote(id, ip) {
  const key = dedupKey(id, ip)
  if (!useRestStore) {
    const now = Date.now()
    const exp = votedMemory.get(key)
    if (exp !== undefined && exp > now) return false
    votedMemory.set(key, now + DEDUP_TTL_S * 1000)
    return true
  }
  const result = await restCommand(['SET', key, '1', 'NX', 'EX', String(DEDUP_TTL_S)])
  return result === 'OK'
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store')
  const ip =
    (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'

  try {
    if (req.method === 'GET') {
      const id = req.query?.id
      if (!BANK_IDS.has(id)) {
        return res.status(400).json({ error: 'unknown dilemma id' })
      }
      if (rateLimited(ip, false)) {
        return res.status(429).json({ error: 'rate limited' })
      }
      const agg = await getAggregate(id)
      return res.status(200).json({ ...agg, store: storeKind })
    }

    if (req.method === 'POST') {
      const expected = process.env.VOTES_WRITE_TOKEN
      if (expected && req.headers['x-votes-token'] !== expected) {
        return res.status(401).json({ error: 'missing write token' })
      }
      let body = req.body
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body)
        } catch {
          return res.status(400).json({ error: 'invalid JSON' })
        }
      }
      const id = body?.id
      const choice = body?.choice
      if (!BANK_IDS.has(id) || (choice !== 'A' && choice !== 'B')) {
        return res.status(400).json({ error: 'invalid vote' })
      }
      if (rateLimited(ip, true)) {
        return res.status(429).json({ error: 'rate limited' })
      }
      // Dedup BEFORE counting: a repeat vote from this IP for this
      // dilemma returns the unchanged aggregate with counted: false.
      const counted = await claimVote(id, ip)
      const agg = counted ? await addVote(id, choice) : await getAggregate(id)
      return res.status(200).json({ ...agg, store: storeKind, counted })
    }

    return res.status(405).json({ error: 'method not allowed' })
  } catch {
    // Storage hiccup: answer 503 so clients fall back to the Semantic Prior.
    return res.status(503).json({ error: 'store unavailable' })
  }
}
