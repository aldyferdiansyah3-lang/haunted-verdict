/**
 * Streak helpers for Haunted Verdict.
 *
 * Requirements: 4.1–4.6
 *
 * Pure functions — no side-effects, no localStorage, no DOM.
 * The store calls reconcileStreak on every load; the UI reads the
 * reconciled state directly from PlayerState.
 */

import type { PlayerState } from '../types'
import { utcToday, utcYesterday } from './date'

// ---------------------------------------------------------------------------
// Reconciliation on load (Requirement 4.4)
// ---------------------------------------------------------------------------

/**
 * Returns a new PlayerState with currentStreak corrected for the current day.
 *
 * Rules:
 *   - If the player last played today or yesterday → streak is intact, no change.
 *   - If lastPlayedDate is anything else (null, or a date before yesterday) →
 *     currentStreak is treated as 0.
 *
 * bestStreak is never lowered (Requirement 4.5).
 * This is a pure function so it can be unit-tested without mocking the store.
 */
export function reconcileStreak(
  state: PlayerState,
  today: string = utcToday(),
  yesterday: string = utcYesterday(),
): PlayerState {
  const { lastPlayedDate } = state
  if (lastPlayedDate === today || lastPlayedDate === yesterday) {
    return state // streak is still live
  }
  // Gap of two or more days — streak resets to 0
  if (state.currentStreak === 0) return state // already 0, avoid a new object
  return { ...state, currentStreak: 0 }
}

// ---------------------------------------------------------------------------
// Streak update after a vote (used by store.recordPlay)
// ---------------------------------------------------------------------------

/**
 * Returns the new currentStreak after a vote result.
 *
 * Requirements:
 *   4.1  majority → streak + 1
 *   4.2  tie     → streak unchanged
 *   4.3  minority → streak = 0
 */
export function nextStreak(
  currentStreak: number,
  result: 'majority' | 'tie' | 'minority',
): number {
  if (result === 'majority') return currentStreak + 1
  if (result === 'minority') return 0
  return currentStreak // tie
}

/**
 * Returns the new bestStreak after a streak update (Requirement 4.5).
 * bestStreak is non-decreasing and always ≥ currentStreak.
 */
export function nextBestStreak(
  bestStreak: number,
  newStreak: number,
): number {
  return Math.max(bestStreak, newStreak)
}
