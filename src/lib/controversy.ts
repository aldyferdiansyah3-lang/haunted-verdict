/**
 * Verdi's Controversy Tell — Haunted Verdict (Requirement 12.1)
 *
 * The costume becomes a mechanic: before voting, Verdi whispers HOW divided
 * the haunted crowd is — derived from the current split's margin — without
 * ever revealing WHICH side is ahead and without any numbers (Requirement
 * 2.1's blind vote stays intact). A player who reads the tell well gains a
 * real strategic signal: a dead heat is a coin flip; a heavy consensus is
 * safer to follow your gut on.
 *
 * Pure functions only — the split itself never leaves this module as data,
 * only as one of four qualitative levels.
 */

import type { CrowdSplit } from '../types'

export type ControversyLevel = 'dead-heat' | 'divided' | 'leaning' | 'consensus'

/**
 * Maps a split to a qualitative controversy level by its margin in
 * percentage points:
 *   < 10 pp  dead-heat   (e.g. 52/48)
 *   < 25 pp  divided     (e.g. 60/40)
 *   < 45 pp  leaning     (e.g. 70/30)
 *   >= 45 pp consensus   (e.g. 75/25)
 */
export function controversyLevel(split: CrowdSplit): ControversyLevel {
  const total = split.votesA + split.votesB
  if (total <= 0) return 'divided'
  const marginPp = (Math.abs(split.votesA - split.votesB) / total) * 100
  if (marginPp < 10) return 'dead-heat'
  if (marginPp < 25) return 'divided'
  if (marginPp < 45) return 'leaning'
  return 'consensus'
}

/** Verdi's whispers, one per level. No side, no numbers — by construction. */
export const CONTROVERSY_WHISPERS: Record<ControversyLevel, string> = {
  'dead-heat':
    'The spirits are torn nearly in half tonight… even I cannot guess their mood.',
  divided:
    'A restless divide hums through the crypt tonight. Choose carefully, mortal.',
  leaning:
    'The crypt leans one way tonight — though I shan’t say which. Trust your instincts.',
  consensus:
    'A heavy consensus haunts tonight. The crowd has all but made up its mind…',
}

export function controversyWhisper(split: CrowdSplit): string {
  return CONTROVERSY_WHISPERS[controversyLevel(split)]
}
