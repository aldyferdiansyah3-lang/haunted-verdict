import { describe, it, expect } from 'vitest'
import { reconcileStreak, nextStreak, nextBestStreak } from './streak'
import { freshState } from './store'
import type { PlayerState } from '../types'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function stateWith(overrides: Partial<PlayerState>): PlayerState {
  return { ...freshState(), ...overrides }
}

// ---------------------------------------------------------------------------
// nextStreak — per-vote rules (Requirements 4.1, 4.2, 4.3)
// ---------------------------------------------------------------------------

describe('nextStreak', () => {
  it('majority increments streak by 1 (Req 4.1)', () => {
    expect(nextStreak(3, 'majority')).toBe(4)
    expect(nextStreak(0, 'majority')).toBe(1)
  })

  it('tie leaves streak unchanged (Req 4.2)', () => {
    expect(nextStreak(5, 'tie')).toBe(5)
    expect(nextStreak(0, 'tie')).toBe(0)
  })

  it('minority resets streak to 0 (Req 4.3)', () => {
    expect(nextStreak(7, 'minority')).toBe(0)
    expect(nextStreak(0, 'minority')).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// nextBestStreak — best is non-decreasing (Requirement 4.5)
// ---------------------------------------------------------------------------

describe('nextBestStreak', () => {
  it('updates best when new streak exceeds it (Req 4.5)', () => {
    expect(nextBestStreak(3, 5)).toBe(5)
  })

  it('keeps best when new streak is lower (Req 4.5)', () => {
    expect(nextBestStreak(10, 2)).toBe(10)
  })

  it('keeps best when equal', () => {
    expect(nextBestStreak(4, 4)).toBe(4)
  })
})

// ---------------------------------------------------------------------------
// reconcileStreak — on-load miss-reset (Requirement 4.4)
// ---------------------------------------------------------------------------

describe('reconcileStreak', () => {
  const TODAY = '2026-10-31'
  const YESTERDAY = '2026-10-30'
  const TWO_DAYS_AGO = '2026-10-29'

  it('preserves streak when lastPlayedDate is today (Req 4.4)', () => {
    const s = stateWith({ currentStreak: 5, lastPlayedDate: TODAY })
    expect(reconcileStreak(s, TODAY, YESTERDAY).currentStreak).toBe(5)
  })

  it('preserves streak when lastPlayedDate is yesterday (Req 4.4)', () => {
    const s = stateWith({ currentStreak: 5, lastPlayedDate: YESTERDAY })
    expect(reconcileStreak(s, TODAY, YESTERDAY).currentStreak).toBe(5)
  })

  it('resets streak to 0 when last played was two days ago (Req 4.4)', () => {
    const s = stateWith({ currentStreak: 5, lastPlayedDate: TWO_DAYS_AGO })
    expect(reconcileStreak(s, TODAY, YESTERDAY).currentStreak).toBe(0)
  })

  it('resets streak to 0 when lastPlayedDate is null (first use) (Req 4.4)', () => {
    const s = stateWith({ currentStreak: 3, lastPlayedDate: null })
    expect(reconcileStreak(s, TODAY, YESTERDAY).currentStreak).toBe(0)
  })

  it('never lowers bestStreak during reconciliation (Req 4.5)', () => {
    const s = stateWith({ currentStreak: 5, bestStreak: 10, lastPlayedDate: TWO_DAYS_AGO })
    const result = reconcileStreak(s, TODAY, YESTERDAY)
    expect(result.currentStreak).toBe(0)
    expect(result.bestStreak).toBe(10)
  })

  it('returns the same object reference when no change is needed', () => {
    const s = stateWith({ currentStreak: 0, lastPlayedDate: null })
    expect(reconcileStreak(s, TODAY, YESTERDAY)).toBe(s)
  })

  it('streak of 0 with an old date stays 0 without allocating a new object', () => {
    const s = stateWith({ currentStreak: 0, lastPlayedDate: TWO_DAYS_AGO })
    expect(reconcileStreak(s, TODAY, YESTERDAY)).toBe(s)
  })
})

// ---------------------------------------------------------------------------
// Integration: streak sequence across multiple days
// ---------------------------------------------------------------------------

describe('streak sequence', () => {
  it('majority → tie → majority → minority → majority gives streak 1', () => {
    let streak = 0
    streak = nextStreak(streak, 'majority') // 1
    streak = nextStreak(streak, 'tie')      // 1
    streak = nextStreak(streak, 'majority') // 2
    streak = nextStreak(streak, 'minority') // 0
    streak = nextStreak(streak, 'majority') // 1
    expect(streak).toBe(1)
  })

  it('best streak tracks the peak across the sequence', () => {
    let streak = 0
    let best = 0
    const results: Array<'majority' | 'tie' | 'minority'> = [
      'majority', 'majority', 'majority', 'minority', 'majority', 'majority',
    ]
    for (const r of results) {
      streak = nextStreak(streak, r)
      best = nextBestStreak(best, streak)
    }
    expect(streak).toBe(2)
    expect(best).toBe(3)
  })
})
