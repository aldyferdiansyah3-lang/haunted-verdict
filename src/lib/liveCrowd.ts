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
 *   - LiveCrowdProvider: serves merge(prior, real aggregate) once a prefetch
 *     of the real aggregate lands in its cache; before that — or after any
 *     fetch failure — it serves the pure prior. addVote never mutates the
 *     cache; it returns the current split plus the player's vote, exactly
 *     like the seeded provider's contract.
 *   - fetchLiveSplit / postVote: the only network surface. Strict timeout,
 *     every failure degrades silently to the prior. postVote is
 *     fire-and-forget and is called by the app AFTER the local verdict.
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

/** Pseudo-vote weight of the Semantic Prior in the Bayesian merge. */
export const PRIOR_WEIGHT = 50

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

/**
 * Fetches the real vote aggregate for a dilemma.
 * Returns null on ANY failure (offline, timeout, HTTP error, bad payload) —
 * callers treat null as "use the prior".
 */
export async function fetchLiveSplit(
  dilemmaId: string,
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<CrowdSplit | null> {
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeoutMs)
    const res = await fetch(`${VOTES_ENDPOINT}?id=${encodeURIComponent(dilemmaId)}`, {
      signal: ctrl.signal,
      headers: { accept: 'application/json' },
    })
    clearTimeout(timer)
    if (!res.ok) return null
    const data: unknown = await res.json()
    return isValidSplit(data) ? { votesA: data.votesA, votesB: data.votesB } : null
  } catch {
    return null
  }
}

/**
 * Submits the player's vote to the aggregate. Fire-and-forget by design
 * (Requirement 11.6): never awaited by the game flow, never throws, and a
 * failure changes nothing about the local verdict.
 */
export function postVote(dilemmaId: string, choice: 'A' | 'B'): void {
  try {
    void fetch(VOTES_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: dilemmaId, choice }),
      keepalive: true,
    }).catch(() => undefined)
  } catch {
    // Network stack unavailable — the local game is unaffected.
  }
}

// ---------------------------------------------------------------------------
// LiveCrowdProvider — prior + real aggregate, cached at the app boundary
// ---------------------------------------------------------------------------

export class LiveCrowdProvider implements CrowdProvider {
  /** Real aggregates by dilemmaId, filled by prefetch(). */
  private realCache = new Map<string, CrowdSplit>()
  private fallback: CrowdProvider

  constructor(fallback: CrowdProvider = semanticPriorProvider) {
    this.fallback = fallback
  }

  /**
   * Fetches the real aggregate for a dilemma and caches it.
   * Resolves true when live data arrived; false when the prior stays in
   * charge. Never rejects.
   */
  async prefetch(dilemmaId: string): Promise<boolean> {
    const real = await fetchLiveSplit(dilemmaId)
    if (real === null) return false
    this.realCache.set(dilemmaId, real)
    return true
  }

  /** Whether live data has landed for this dilemma. */
  hasLiveData(dilemmaId: string): boolean {
    return this.realCache.has(dilemmaId)
  }

  /** Directly seed the cache (used by tests and by post-vote refresh). */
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

/** App-wide live provider singleton (the app layer owns prefetching). */
export const liveCrowdProvider = new LiveCrowdProvider()
