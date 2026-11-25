/**
 * UTC day helpers for Haunted Verdict.
 *
 * All "game day" concepts are anchored to UTC midnight so that every player
 * on the same calendar date sees the same dilemma (Requirement 1.3).
 */

import { DILEMMAS } from '../data/dilemmas'

// ---------------------------------------------------------------------------
// Core UTC helpers
// ---------------------------------------------------------------------------

/**
 * Returns the current UTC date as an ISO date string "YYYY-MM-DD".
 * This is the canonical Game Day identifier.
 */
export function utcToday(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Returns yesterday's UTC date as "YYYY-MM-DD".
 */
export function utcYesterday(): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

/**
 * Converts an ISO date string "YYYY-MM-DD" to the number of whole days
 * elapsed since the Unix epoch (1970-01-01 UTC).
 */
export function daysSinceEpoch(dateStr: string): number {
  const ms = Date.UTC(
    parseInt(dateStr.slice(0, 4), 10),
    parseInt(dateStr.slice(5, 7), 10) - 1,
    parseInt(dateStr.slice(8, 10), 10),
  )
  return Math.floor(ms / 86_400_000)
}

// ---------------------------------------------------------------------------
// Dilemma rotation (Requirements 1.1, 1.2, 1.3)
// ---------------------------------------------------------------------------

/**
 * Returns the 0-based index into the dilemma bank for the given date.
 * Deterministic: same date → same index on every device.
 */
export function dilemmaIndexForDate(dateStr: string): number {
  return daysSinceEpoch(dateStr) % DILEMMAS.length
}

/**
 * Returns the Dilemma for the given UTC date string.
 */
export function dilemmaForDate(dateStr: string) {
  return DILEMMAS[dilemmaIndexForDate(dateStr)]
}

/**
 * Returns today's Dilemma (Requirement 1.1).
 */
export function todaysDilemma() {
  return dilemmaForDate(utcToday())
}

/**
 * Returns yesterday's Dilemma (used for Yesterday's Verdict, Requirement 6).
 */
export function yesterdaysDilemma() {
  return dilemmaForDate(utcYesterday())
}

// ---------------------------------------------------------------------------
// Countdown to next midnight UTC (Requirement 1.4)
// ---------------------------------------------------------------------------

/**
 * Returns the number of milliseconds until the next UTC midnight.
 * Always > 0 and ≤ 86_400_000.
 */
export function msUntilNextMidnightUTC(): number {
  const now = Date.now()
  const nextMidnight =
    Math.floor(now / 86_400_000) * 86_400_000 + 86_400_000
  return nextMidnight - now
}

/**
 * Formats a millisecond duration as "HH:MM:SS".
 */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':')
}
