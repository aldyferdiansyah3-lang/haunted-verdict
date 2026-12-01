/**
 * Unit tests — Live Crowd layer (Requirement 11)
 *
 * Covers the Semantic Prior provider, the Bayesian merge, the
 * LiveCrowdProvider cache behaviour, and the network surface's silent
 * degradation. Property-level invariants live in properties.test.ts
 * (Property 8).
 */

import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  PRIOR_POOL,
  PRIOR_WEIGHT,
  SemanticPriorProvider,
  LiveCrowdProvider,
  mergeWithPrior,
  semanticPriorSplit,
  semanticPriorProvider,
  postVoteAndAggregate,
} from './liveCrowd'
import { controversyWhisper } from './controversy'
import { DILEMMAS } from '../data/dilemmas'
import { priorForContent } from '../data/priors'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Semantic Prior table', () => {
  it('has a content-keyed prior for every dilemma in the bank', () => {
    for (const d of DILEMMAS) {
      const p = priorForContent(d.question, d.optionA, d.optionB)
      expect(p, `missing prior for ${d.id}`).not.toBeNull()
      expect(p!.priorA).toBeGreaterThanOrEqual(35)
      expect(p!.priorA).toBeLessThanOrEqual(65)
      expect(p!.reason.length).toBeGreaterThan(0)
    }
  })

  it('priors vary with content (not a constant, not clustered at 50)', () => {
    const values = DILEMMAS.map(
      (d) => priorForContent(d.question, d.optionA, d.optionB)!.priorA,
    )
    expect(new Set(values).size).toBeGreaterThanOrEqual(10)
  })

  it('unknown content has no prior (edited text must be re-estimated)', () => {
    expect(
      priorForContent('A brand new question?', 'Something', 'Something else'),
    ).toBeNull()
  })
})

describe('semanticPriorSplit', () => {
  it('sums to PRIOR_POOL and stays in the 35–65 band for the whole bank', () => {
    for (const d of DILEMMAS) {
      const s = semanticPriorSplit(d)
      expect(s.votesA + s.votesB).toBe(PRIOR_POOL)
      expect(s.votesA / PRIOR_POOL).toBeGreaterThanOrEqual(0.35)
      expect(s.votesA / PRIOR_POOL).toBeLessThanOrEqual(0.65)
    }
  })

  it('follows content, not ID: same text under a new ID gives the same split', () => {
    const original = DILEMMAS[0]
    const renamed = { ...original, id: 'hv-999-renamed' }
    expect(semanticPriorSplit(renamed)).toEqual(semanticPriorSplit(original))
  })

  it('falls back to neutral 50/50 for unestimated content', () => {
    const novel = {
      id: 'hv-new',
      tag: 'test',
      question: 'Unheard of?',
      optionA: 'This',
      optionB: 'That',
    }
    expect(semanticPriorSplit(novel)).toEqual({
      votesA: PRIOR_POOL / 2,
      votesB: PRIOR_POOL / 2,
    })
  })
})

describe('SemanticPriorProvider', () => {
  it('addVote increments only the chosen side and does not mutate', () => {
    const provider = new SemanticPriorProvider()
    const before = provider.getSplit('hv-001')
    const after = provider.addVote('hv-001', 'B')
    expect(after.votesA).toBe(before.votesA)
    expect(after.votesB).toBe(before.votesB + 1)
    expect(provider.getSplit('hv-001')).toEqual(before)
  })
})

describe('mergeWithPrior (Bayesian smoothing)', () => {
  it('with zero real votes, returns the prior rescaled to PRIOR_WEIGHT', () => {
    const prior = { votesA: 620, votesB: 380 }
    const merged = mergeWithPrior(prior, { votesA: 0, votesB: 0 })
    expect(merged.votesA + merged.votesB).toBe(PRIOR_WEIGHT)
    // Percentages preserved within rounding: one pseudo-vote is worth
    // 1/PRIOR_WEIGHT of the total, so the worst-case drift per side is
    // half a pseudo-vote (0.5 / PRIOR_WEIGHT).
    expect(Math.abs(merged.votesA / PRIOR_WEIGHT - 0.62)).toBeLessThanOrEqual(
      0.5 / PRIOR_WEIGHT + 1e-9,
    )
  })

  it('real votes add on top of the prior pseudo-counts', () => {
    const prior = { votesA: 500, votesB: 500 }
    const merged = mergeWithPrior(prior, { votesA: 30, votesB: 10 })
    expect(merged.votesA).toBe(PRIOR_WEIGHT / 2 + 30)
    expect(merged.votesB).toBe(PRIOR_WEIGHT / 2 + 10)
  })

  it('a single real vote can never produce a 100–0 split', () => {
    const prior = { votesA: 350, votesB: 650 }
    const merged = mergeWithPrior(prior, { votesA: 1, votesB: 0 })
    expect(merged.votesB).toBeGreaterThan(0)
    expect(merged.votesA).toBeGreaterThan(0)
  })
})

describe('LiveCrowdProvider', () => {
  it('serves the pure prior until live data lands', () => {
    const live = new LiveCrowdProvider()
    const prior = new SemanticPriorProvider()
    expect(live.hasLiveData('hv-001')).toBe(false)
    expect(live.getSplit('hv-001')).toEqual(prior.getSplit('hv-001'))
  })

  it('serves prior + real aggregate once seeded', () => {
    const live = new LiveCrowdProvider()
    live.setRealAggregate('hv-001', { votesA: 10, votesB: 0 })
    const split = live.getSplit('hv-001')
    const priorOnly = new SemanticPriorProvider().getSplit('hv-001')
    // Merged A share must exceed the prior-only share after 10 real A votes
    expect(split.votesA / (split.votesA + split.votesB)).toBeGreaterThan(
      priorOnly.votesA / (priorOnly.votesA + priorOnly.votesB),
    )
    expect(live.hasLiveData('hv-001')).toBe(true)
  })

  it('addVote adds the player vote on top without mutating the cache', () => {
    const live = new LiveCrowdProvider()
    live.setRealAggregate('hv-001', { votesA: 3, votesB: 3 })
    const before = live.getSplit('hv-001')
    const after = live.addVote('hv-001', 'A')
    expect(after.votesA).toBe(before.votesA + 1)
    expect(after.votesB).toBe(before.votesB)
    expect(live.getSplit('hv-001')).toEqual(before)
  })

  it('commitVote resolves false (prior stays in charge) when the network fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline')
      }),
    )
    const live = new LiveCrowdProvider()
    await expect(live.commitVote('hv-001', 'A')).resolves.toBe(false)
    expect(live.hasLiveData('hv-001')).toBe(false)
    expect(live.getSplit('hv-001')).toEqual(
      new SemanticPriorProvider().getSplit('hv-001'),
    )
  })

  it('commitVote caches the aggregate minus the committed vote, so addVote restores it exactly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ votesA: 8, votesB: 2, counted: true }),
      })),
    )
    const live = new LiveCrowdProvider()
    await expect(live.commitVote('hv-001', 'A')).resolves.toBe(true)
    expect(live.hasLiveData('hv-001')).toBe(true)
    const prior = new SemanticPriorProvider().getSplit('hv-001')
    // The reveal (addVote re-adds the player's vote) must equal the merge
    // with the aggregate the endpoint actually returned.
    expect(live.addVote('hv-001', 'A')).toEqual(
      mergeWithPrior(prior, { votesA: 8, votesB: 2 }),
    )
  })

  it('commitVote keeps a deduplicated aggregate untouched (counted: false)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ votesA: 5, votesB: 5, counted: false }),
      })),
    )
    const live = new LiveCrowdProvider()
    await expect(live.commitVote('hv-001', 'A')).resolves.toBe(true)
    const prior = new SemanticPriorProvider().getSplit('hv-001')
    expect(live.getSplit('hv-001')).toEqual(
      mergeWithPrior(prior, { votesA: 5, votesB: 5 }),
    )
  })
})

describe('postVoteAndAggregate (the only network surface)', () => {
  it('returns null on HTTP error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })),
    )
    await expect(postVoteAndAggregate('hv-001', 'A')).resolves.toBeNull()
  })

  it('returns null on a malformed payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ votesA: 'many', votesB: -3 }),
      })),
    )
    await expect(postVoteAndAggregate('hv-001', 'A')).resolves.toBeNull()
  })

  it('returns null when the network is down', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline')
      }),
    )
    await expect(postVoteAndAggregate('hv-001', 'A')).resolves.toBeNull()
  })

  it('returns the aggregate on success, counted defaulting to true', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ votesA: 12, votesB: 9 }),
      })),
    )
    await expect(postVoteAndAggregate('hv-001', 'A')).resolves.toEqual({
      aggregate: { votesA: 12, votesB: 9 },
      counted: true,
    })
  })

  it('passes a deduplication verdict (counted: false) through untouched', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ votesA: 12, votesB: 9, counted: false }),
      })),
    )
    await expect(postVoteAndAggregate('hv-001', 'A')).resolves.toEqual({
      aggregate: { votesA: 12, votesB: 9 },
      counted: false,
    })
  })
})

describe('blind-vote network integrity (audit fix 2)', () => {
  it('the whole pre-vote path performs ZERO network calls', () => {
    const fetchSpy = vi.fn(async () => {
      throw new Error('network must not be touched before commit')
    })
    vi.stubGlobal('fetch', fetchSpy)

    // Everything the pre-vote UI touches: the prior split behind Verdi's
    // whisper, the whisper itself, and a fresh live provider that has
    // committed nothing yet.
    const dilemma = DILEMMAS[0]
    const whisper = controversyWhisper(
      semanticPriorProvider.getSplit(dilemma.id),
    )
    expect(typeof whisper).toBe('string')
    expect(whisper).not.toMatch(/\d/)

    const live = new LiveCrowdProvider()
    expect(live.getSplit(dilemma.id)).toEqual(
      semanticPriorProvider.getSplit(dilemma.id),
    )
    expect(live.hasLiveData(dilemma.id)).toBe(false)

    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('the first network call a client ever makes is the vote POST itself', async () => {
    let seenInit: RequestInit | undefined
    const fetchSpy = vi.fn(
      async (_url: string, init?: RequestInit) => {
        seenInit = init
        return {
          ok: true,
          json: async () => ({ votesA: 1, votesB: 0, counted: true }),
        }
      },
    )
    vi.stubGlobal('fetch', fetchSpy)

    const live = new LiveCrowdProvider()
    await live.commitVote('hv-001', 'A')

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(seenInit?.method).toBe('POST')
    expect(JSON.parse(String(seenInit?.body))).toEqual({
      id: 'hv-001',
      choice: 'A',
    })
  })
})
