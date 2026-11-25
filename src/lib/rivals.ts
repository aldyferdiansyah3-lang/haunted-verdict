/**
 * Rival Spirits — Haunted Verdict
 *
 * Requirements: 5.1–5.4
 *
 * Each rival's score on date D is:
 *   baseScore + Σ dailyGain(seed, day) for each day from launch epoch to D.
 *
 * dailyGain is seeded from (seed + ":" + daysSinceEpoch(day)) and maps to
 * {0, 5, 10} — the same set of gains a real player can earn.
 *
 * Scores are non-decreasing over time (Correctness Property 7) and include
 * no future days (Req 5.3).
 *
 * All functions are pure; no side-effects.
 */

import type { RivalSpirit } from '../types'
import { daysSinceEpoch, utcToday } from './date'

// ---------------------------------------------------------------------------
// Launch epoch — day 0 of the game (all rivals start accumulating from here)
// ---------------------------------------------------------------------------

/** The first date the game is considered "live". Rivals earn from this day on. */
export const LAUNCH_DATE = '2026-10-01'
export const LAUNCH_DAY = daysSinceEpoch(LAUNCH_DATE)

// ---------------------------------------------------------------------------
// Rival definitions (Requirement 5.1)
// ---------------------------------------------------------------------------

export const RIVALS: RivalSpirit[] = [
  { name: 'Baron Bonechill',  emoji: '💀', baseScore:  30, seed: 'baron' },
  { name: 'Countess Cobweb',  emoji: '🕷️', baseScore:  50, seed: 'countess' },
  { name: 'Pumpkin Pete',     emoji: '🎃', baseScore:  10, seed: 'pete' },
  { name: 'Madame Murk',      emoji: '🔮', baseScore:  70, seed: 'madame' },
  { name: 'Sir Rattlebones',  emoji: '🦴', baseScore:   0, seed: 'rattles' },
]

// ---------------------------------------------------------------------------
// FNV-1a 32-bit (same as crowd.ts — kept local to avoid circular imports)
// ---------------------------------------------------------------------------

function fnv1a32(str: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

// ---------------------------------------------------------------------------
// Daily gain for a rival on a given absolute day index
// ---------------------------------------------------------------------------

/**
 * Returns the gain (0, 5, or 10) for a rival on a given day.
 * Deterministic: same (seed, dayIndex) → same gain, always.
 */
export function rivalDailyGain(seed: string, dayIndex: number): 0 | 5 | 10 {
  const h = fnv1a32(`${seed}:${dayIndex}`)
  const v = h % 3  // 0 | 1 | 2
  return (v === 0 ? 0 : v === 1 ? 5 : 10) as 0 | 5 | 10
}

// ---------------------------------------------------------------------------
// Score for a rival on a given date (Requirement 5.3)
// ---------------------------------------------------------------------------

/**
 * Returns the total score for a rival as of `dateStr` (defaults to today).
 *
 * Sums dailyGain from LAUNCH_DAY through daysSinceEpoch(dateStr) inclusive.
 * Clamps to today — no future-day scores (Correctness Property 7).
 */
export function rivalScore(rival: RivalSpirit, dateStr: string = utcToday()): number {
  const todayDay = daysSinceEpoch(utcToday())
  const targetDay = Math.min(daysSinceEpoch(dateStr), todayDay)

  let total = rival.baseScore
  for (let d = LAUNCH_DAY; d <= targetDay; d++) {
    total += rivalDailyGain(rival.seed, d)
  }
  return total
}

// ---------------------------------------------------------------------------
// Leaderboard row
// ---------------------------------------------------------------------------

export interface LeaderboardRow {
  rank: number
  name: string
  emoji: string
  score: number
  isPlayer: boolean
}

/**
 * Builds the full ranked list (rivals + player), sorted by score descending,
 * with ties broken alphabetically by name.
 *
 * Returns:
 *   - `topFive`: the top-5 rows (Requirement 5.1)
 *   - `playerRow`: the player's row with their real rank (Requirement 5.2);
 *     null if the player is already in the top 5
 */
export function buildLeaderboard(
  playerScore: number,
  playerName: string = 'You',
  dateStr: string = utcToday(),
): { topFive: LeaderboardRow[]; playerRow: LeaderboardRow | null } {
  const rows: Omit<LeaderboardRow, 'rank'>[] = RIVALS.map((r) => ({
    name: r.name,
    emoji: r.emoji,
    score: rivalScore(r, dateStr),
    isPlayer: false,
  }))

  rows.push({ name: playerName, emoji: '👻', score: playerScore, isPlayer: true })

  // Sort descending by score, alphabetically by name on ties
  rows.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))

  const ranked: LeaderboardRow[] = rows.map((r, i) => ({ ...r, rank: i + 1 }))

  const topFive = ranked.slice(0, 5)
  const playerInTop5 = topFive.some((r) => r.isPlayer)
  const playerRow = playerInTop5 ? null : (ranked.find((r) => r.isPlayer) ?? null)

  return { topFive, playerRow }
}
