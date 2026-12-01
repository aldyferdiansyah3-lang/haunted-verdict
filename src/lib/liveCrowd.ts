/**
 * Live Crowd — Haunted Verdict (Requirement 11)
 *
 * Layers real human votes on top of the content-derived Semantic Prior,
 * WITHOUT touching the pure game core:
 *
 *   - SemanticPriorProvider: pure local provider backed by src/data/priors.ts
 *     (estimates read from the dilemma's CONTENT — never hashed from its ID).
 *     This is also the total offline fallback: the game is fully playable
 *     with no network at all.
 *   - mergeWithPrior: Bayesian smoothing. The prior counts as PRIOR_WEIGHT
 *     pseudo-votes; real votes add on top, so the split shifts monotonically
 *     as real players vote and can never collapse to 100–0 on vote #1.
 *   - LiveCrowdProvider: serves merge(prior, real aggregate) once the
 *     player's own vote has been committed and the endpoint's aggregate
 *     has landed in its cache; before that — or after any network
 *     failure — it serves the pure prior. addVote never mutates the
 *     cache; it returns the current split plus the player's vote, exactly
 *     like the seeded provider's contract.
 *   - postVoteAndAggregate: the ONLY network surface, by design. There is
 *     deliberately no read path: no tally can be fetched before a vote
 *     exists, so the blind vote (Requirement 2.1) holds at the network
 *     layer too, not just in the DOM. Verdi's pre-vote whisper is
 *     computed from the Semantic Prior alone. Strict timeout; every
 *     failure degrades silently to the prior.
 *
 * The seeded provider in crowd.ts remains the deterministic test oracle for
 * the pure core (Properties 1–7 run against it unchanged). The production
 * app injects LiveCrowdProvider through applyVote's provider parameter.
 */

import type { CrowdSplit, Dilemma } from '../types'
import type { CrowdProvider } from './crowd'
import { DILEMMAS } from '../data/dilemmas'
import { priorForContent } from '../data/priors'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * Pseudo-vote weight of the Semantic Prior in the Bayesian merge.
 * Deliberately small (audit fix, 1 Dec): the prior steadies the reveal
 * but must never outvote the room — a bloc of about five real players
 * voting together overturns even a 65/35 prior. Server-side dedup (one
 * vote per IP per dilemma per day, api/votes.js) is what makes a small
 * weight safe: a single spammer can no longer inflate the aggregate.
 */
export const PRIOR_WEIGHT = 10

/** Believable crowd pool the prior is expressed over (display realism). */
export const PRIOR_POOL = 1000

/** Hard network budget for the votes endpoint (Requirement 11.5). */
export const FETCH_TIMEOUT_MS = 2000

const VOTES_ENDPOINT = '/api/votes'

// ---------------------------------------------------------------------------
// Semantic Prior split
// ---------------------------------------------------------------------------

function dilemmaById(dilemmaId: string): Dilemma | undefined {
  return DILEMMAS.find((d) => d.id === dilemmaId)
}

/**
 * The Semantic Prior as a CrowdSplit over PRIOR_POOL votes.
 * Content-keyed: the estimate follows the dilemma's question/options, so
 * editing the text (with a re-estimated prior) changes the split, while
 * renaming an ID changes nothing. Unknown content → neutral 50/50.
 */
export function semanticPriorSplit(dilemma: Dilemma): CrowdSplit {
  const prior = priorForContent(dilemma.question, dilemma.optionA, dilemma.optionB)
  const priorA = prior ? prior.priorA : 50
  const votesA = Math.round((priorA / 100) * PRIOR_POOL)
  return { votesA, votesB: PRIOR_POOL - votesA }
}

// ---------------------------------------------------------------------------
// Bayesian merge (prior pseudo-counts + real votes)
// ---------------------------------------------------------------------------

/**
 * Combines a prior split with the real vote aggregate.
 * The prior contributes exactly PRIOR_WEIGHT pseudo-votes in its own
 * proportion; real votes add on top. With zero real votes the result is
 * the prior rescaled to PRIOR_WEIGHT total (same percentages).
 */
export function mergeWithPrior(prior: CrowdSplit, real: CrowdSplit): CrowdSplit {
  const priorTotal = prior.votesA + prior.votesB
  if (priorTotal <= 0) return { votesA: real.votesA, votesB: real.votesB }
  const wA = Math.round((prior.votesA / priorTotal) * PRIOR_WEIGHT)
  const wB = PRIOR_WEIGHT - wA
  return { votesA: wA + real.votesA, votesB: wB + real.votesB }
}

// ---------------------------------------------------------------------------
// SemanticPriorProvider — pure local provider (the fallback)
// ---------------------------------------------------------------------------

export class SemanticPriorProvider implements CrowdProvider {
  getSplit(dilemmaId: string): CrowdSplit {
    const dilemma = dilemmaById(dilemmaId)
    if (!dilemma) return { votesA: PRIOR_POOL / 2, votesB: PRIOR_POOL / 2 }
    return semanticPriorSplit(dilemma)
  }

  addVote(dilemmaId: string, choice: 'A' | 'B'): CrowdSplit {
    const base = this.getSplit(dilemmaId)
    return {
      votesA: base.votesA + (choice === 'A' ? 1 : 0),
      votesB: base.votesB + (choice === 'B' ? 1 : 0),
    }
  }
}

/** Shared pure fallback instance. */
export const semanticPriorProvider = new SemanticPriorProvider()

// ---------------------------------------------------------------------------
// Network surface — strict timeout, silent degradation
// ---------------------------------------------------------------------------

function isValidSplit(x: unknown): x is CrowdSplit {
  if (typeof x !== 'object' || x === null) return false
  const s = x as Record<string, unknown>
  return (
    Number.isInteger(s.votesA) &&
    Number.isInteger(s.votesB) &&
    (s.votesA as number) >= 0 &&
    (s.votesB as number) >= 0
  )
}

export interface VoteCommitResult {
  /** The real aggregate AFTER this vote was recorded. */
  aggregate: CrowdSplit
  /** False when the endpoint deduplicated this vote (not re-counted). */
  counted: boolean
}

/**
 * Commits the player's vote and returns the updated real aggregate.
 * This POST is the first — and only — network call the client ever
 * makes: it happens because the player voted, never before.
 * Returns null on ANY failure (offline, timeout, HTTP error, bad
 * payload) — callers treat null as "use the prior".
 */
export async function postVoteAndAggregate(
  dilemmaId: string,
  choice: 'A' | 'B',
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<VoteCommitResult | null> {
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeoutMs)
    const res = await fetch(VOTES_ENDPOINT, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({ id: dilemmaId, choice }),
    })
    clearTimeout(timer)
    if (!res.ok) return null
    const data: unknown = await res.json()
    if (!isValidSplit(data)) return null
    const counted = (data as unknown as { counted?: unknown }).counted
    return {
      aggregate: { votesA: data.votesA, votesB: data.votesB },
      counted: counted !== false,
    }
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// LiveCrowdProvider — prior + real aggregate, cached at the app boundary
// ---------------------------------------------------------------------------

export class LiveCrowdProvider implements CrowdProvider {
  /** Real aggregates by dilemmaId, filled ONLY by commitVote(). */
  private realCache = new Map<string, CrowdSplit>()
  private fallback: CrowdProvider

  constructor(fallback: CrowdProvider = semanticPriorProvider) {
    this.fallback = fallback
  }

  /**
   * Commits the player's vote to the endpoint and caches the returned
   * aggregate. Resolves true when live data landed; false when the prior
   * stays in charge. Never rejects.
   *
   * The returned aggregate already includes this vote when it was
   * counted, so the cache stores the aggregate MINUS this vote:
   * applyVote's addVote re-adds exactly one vote, and because the merge
   * is linear in the real counts the revealed split equals
   * merge(prior, returned aggregate) either way. When the endpoint
   * deduplicated the vote (counted === false) the aggregate is cached
   * untouched.
   */
  async commitVote(dilemmaId: string, choice: 'A' | 'B'): Promise<boolean> {
    const result = await postVoteAndAggregate(dilemmaId, choice)
    if (result === null) return false
    const { aggregate, counted } = result
    const pre = counted
      ? {
          votesA: Math.max(0, aggregate.votesA - (choice === 'A' ? 1 : 0)),
          votesB: Math.max(0, aggregate.votesB - (choice === 'B' ? 1 : 0)),
        }
      : aggregate
    this.realCache.set(dilemmaId, pre)
    return true
  }

  /** Whether live data has landed for this dilemma. */
  hasLiveData(dilemmaId: string): boolean {
    return this.realCache.has(dilemmaId)
  }

  /** Directly seed the cache (used by tests). */
  setRealAggregate(dilemmaId: string, real: CrowdSplit): void {
    this.realCache.set(dilemmaId, { votesA: real.votesA, votesB: real.votesB })
  }

  getSplit(dilemmaId: string): CrowdSplit {
    const real = this.realCache.get(dilemmaId)
    if (!real) return this.fallback.getSplit(dilemmaId)
    return mergeWithPrior(this.fallback.getSplit(dilemmaId), real)
  }

  addVote(dilemmaId: string, choice: 'A' | 'B'): CrowdSplit {
    const base = this.getSplit(dilemmaId)
    return {
      votesA: base.votesA + (choice === 'A' ? 1 : 0),
      votesB: base.votesB + (choice === 'B' ? 1 : 0),
    }
  }
}

/** App-wide live provider singleton (the app layer owns committing). */
export const liveCrowdProvider = new LiveCrowdProvider()
