/**
 * Crowd Baseline Provider — Haunted Verdict
 *
 * Implements Requirement 8:
 *   8.1  Deterministic baseline from dilemma ID (same ID → same split, always)
 *   8.2  Each side holds 35–65 % of baseline votes
 *   8.3  CrowdProvider interface isolates crowd data so a backend can replace
 *        the local seeded implementation without touching game logic
 */

import type { CrowdSplit } from '../types'

// ---------------------------------------------------------------------------
// Interface (Requirement 8.3)
// ---------------------------------------------------------------------------

export interface CrowdProvider {
  /** Return the current split for a dilemma (before any extra vote). */
  getSplit(dilemmaId: string): CrowdSplit
  /**
   * Return a new split after adding one vote for the given choice.
   * Does NOT mutate; the caller decides whether to persist.
   */
  addVote(dilemmaId: string, choice: 'A' | 'B'): CrowdSplit
}

// ---------------------------------------------------------------------------
// FNV-1a 32-bit hash (fast, no deps, stable across environments)
// ---------------------------------------------------------------------------

function fnv1a32(str: string): number {
  let hash = 0x811c9dc5 // FNV offset basis
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i)
    // 32-bit FNV prime multiply via 32-bit unsigned arithmetic
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0 // force unsigned 32-bit
}

// ---------------------------------------------------------------------------
// Seeded baseline derivation
// ---------------------------------------------------------------------------

/** Total baseline vote pool: pseudo-randomly 900–2400 per dilemma. */
function baselineTotal(dilemmaId: string): number {
  const h = fnv1a32(dilemmaId + ':total')
  // Map [0, 2^32) → [900, 2400]
  return 900 + (h % 1501)
}

/**
 * A-share in [0.35, 0.65].
 * We map the hash to an integer in [35, 65] then divide by 100 so the
 * share resolution is 1 pp — simple and stable.
 */
function baselineAShare(dilemmaId: string): number {
  const h = fnv1a32(dilemmaId + ':share')
  // 31 steps: 35, 36, … 65  → (h % 31) + 35
  return ((h % 31) + 35) / 100
}

/**
 * Returns the deterministic baseline CrowdSplit for a dilemma.
 * This is the crowd state BEFORE the player votes.
 */
export function baselineSplit(dilemmaId: string): CrowdSplit {
  const total = baselineTotal(dilemmaId)
  const shareA = baselineAShare(dilemmaId)
  const votesA = Math.round(total * shareA)
  const votesB = total - votesA
  return { votesA, votesB }
}

// ---------------------------------------------------------------------------
// Largest-remainder rounding (percentages that always sum to 100)
// ---------------------------------------------------------------------------

/**
 * Given two vote counts, returns [pctA, pctB] as integers that sum to 100.
 * Uses the largest-remainder (Hamilton) method (Requirement 3.5).
 */
export function toPercents(votesA: number, votesB: number): [number, number] {
  const total = votesA + votesB
  if (total === 0) return [50, 50]

  const rawA = (votesA / total) * 100
  const rawB = (votesB / total) * 100

  const floorA = Math.floor(rawA)
  const floorB = Math.floor(rawB)
  const remainder = 100 - floorA - floorB

  // Award the leftover integer point to whichever has the larger fractional part
  if (remainder === 0) return [floorA, floorB]
  const fracA = rawA - floorA
  const fracB = rawB - floorB
  if (fracA >= fracB) return [floorA + remainder, floorB]
  return [floorA, floorB + remainder]
}

// ---------------------------------------------------------------------------
// SeededCrowdProvider (Requirement 8.3)
// ---------------------------------------------------------------------------

/**
 * A pure, local CrowdProvider backed by deterministic seeded baselines.
 * No state is mutated; addVote returns a new split with the player's
 * single vote added on top of the stable baseline.
 */
export class SeededCrowdProvider implements CrowdProvider {
  getSplit(dilemmaId: string): CrowdSplit {
    return baselineSplit(dilemmaId)
  }

  addVote(dilemmaId: string, choice: 'A' | 'B'): CrowdSplit {
    const base = baselineSplit(dilemmaId)
    return {
      votesA: base.votesA + (choice === 'A' ? 1 : 0),
      votesB: base.votesB + (choice === 'B' ? 1 : 0),
    }
  }
}

/** Default singleton — import this throughout the app. */
export const crowdProvider: CrowdProvider = new SeededCrowdProvider()
