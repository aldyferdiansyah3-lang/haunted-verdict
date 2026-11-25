import type { PlayerState, PlayRecord } from '../types'
import { reconcileStreak, nextStreak, nextBestStreak } from './streak'

const STORAGE_KEY = 'haunted-verdict-v1'

/** The initial state returned when no saved data exists. */
export function freshState(): PlayerState {
  return {
    totalPoints: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastPlayedDate: null,
    history: {},
  }
}

/**
 * Load PlayerState from localStorage.
 * Returns a fresh state if the key is absent, the JSON is malformed,
 * or any required field is the wrong type (Requirement 7.3).
 */
export function loadState(): PlayerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return freshState()

    const parsed: unknown = JSON.parse(raw)
    if (!isValidPlayerState(parsed)) return freshState()

    // Reconcile streak on load — zeroes it if the player missed a day (Req 4.4)
    return reconcileStreak(parsed)
  } catch {
    // JSON.parse failure or any unexpected error — start fresh
    return freshState()
  }
}

/**
 * Persist PlayerState to localStorage.
 * Silently swallows write errors (e.g. storage quota exceeded) so the
 * game keeps working even if persistence fails.
 */
export function saveState(state: PlayerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Quota exceeded or private-browsing restriction — not fatal
  }
}

/**
 * Record a completed vote and update points/streak in one atomic write.
 * Accepts an already-computed PlayRecord (produced by game.ts) so the
 * store stays free of game logic.
 */
export function recordPlay(record: PlayRecord): PlayerState {
  const state = loadState()

  // One-vote-per-day guard at the data layer (Requirement 2.4)
  if (state.history[record.date] !== undefined) {
    return state // already recorded — no-op
  }

  const newTotal = state.totalPoints + record.pointsEarned

  // Streak rules live in streak.ts (pure functions, unit-tested there)
  const newStreak = nextStreak(state.currentStreak, record.result)
  const newBest = nextBestStreak(state.bestStreak, newStreak)

  const next: PlayerState = {
    totalPoints: newTotal,
    currentStreak: newStreak,
    bestStreak: newBest,
    lastPlayedDate: record.date,
    history: { ...state.history, [record.date]: record },
  }

  saveState(next)
  return next
}

// ---------------------------------------------------------------------------
// Type guard — validates the shape of data coming out of localStorage
// ---------------------------------------------------------------------------

function isValidPlayerState(value: unknown): value is PlayerState {
  if (typeof value !== 'object' || value === null) return false

  const v = value as Record<string, unknown>

  if (typeof v.totalPoints !== 'number') return false
  if (typeof v.currentStreak !== 'number') return false
  if (typeof v.bestStreak !== 'number') return false
  if (v.lastPlayedDate !== null && typeof v.lastPlayedDate !== 'string')
    return false
  if (typeof v.history !== 'object' || v.history === null) return false

  // Validate each PlayRecord in history
  for (const record of Object.values(v.history)) {
    if (!isValidPlayRecord(record)) return false
  }

  return true
}

function isValidPlayRecord(value: unknown): value is PlayRecord {
  if (typeof value !== 'object' || value === null) return false

  const r = value as Record<string, unknown>

  if (typeof r.date !== 'string') return false
  if (typeof r.dilemmaId !== 'string') return false
  if (r.choice !== 'A' && r.choice !== 'B') return false
  if (
    r.result !== 'majority' &&
    r.result !== 'tie' &&
    r.result !== 'minority'
  )
    return false
  if (typeof r.pointsEarned !== 'number') return false
  if (typeof r.splitA !== 'number') return false
  if (typeof r.splitB !== 'number') return false

  return true
}
