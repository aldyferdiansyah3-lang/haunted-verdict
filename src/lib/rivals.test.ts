import { describe, it, expect } from 'vitest'
import {
  RIVALS,
  LAUNCH_DATE,
  rivalDailyGain,
  rivalScore,
  buildLeaderboard,
} from './rivals'
import { daysSinceEpoch, utcToday } from './date'

// ---------------------------------------------------------------------------
// rivalDailyGain
// ---------------------------------------------------------------------------

describe('rivalDailyGain', () => {
  it('only ever returns 0, 5, or 10', () => {
    for (const r of RIVALS) {
      for (let d = 0; d < 100; d++) {
        const g = rivalDailyGain(r.seed, d)
        expect([0, 5, 10]).toContain(g)
      }
    }
  })

  it('is deterministic — same seed+day always gives the same gain', () => {
    expect(rivalDailyGain('baron', 42)).toBe(rivalDailyGain('baron', 42))
  })

  it('different seeds usually give different gains on the same day', () => {
    const gains = RIVALS.map((r) => rivalDailyGain(r.seed, 7))
    expect(new Set(gains).size).toBeGreaterThan(1)
  })
})

// ---------------------------------------------------------------------------
// rivalScore — determinism and non-decreasing (Req 5.3, Property 7)
// ---------------------------------------------------------------------------

describe('rivalScore', () => {
  it('is deterministic — same rival + date always gives the same score', () => {
    for (const r of RIVALS) {
      expect(rivalScore(r, '2026-10-31')).toBe(rivalScore(r, '2026-10-31'))
    }
  })

  it('is non-decreasing over consecutive dates (Property 7)', () => {
    const dates = ['2026-10-02', '2026-10-03', '2026-10-10', '2026-11-30']
    for (const r of RIVALS) {
      let prev = -1
      for (const d of dates) {
        const s = rivalScore(r, d)
        expect(s).toBeGreaterThanOrEqual(prev)
        prev = s
      }
    }
  })

  it('never exceeds the score as of today (no future days, Property 7)', () => {
    // A far-future date must clamp to today's score
    for (const r of RIVALS) {
      expect(rivalScore(r, '2099-12-31')).toBe(rivalScore(r, utcToday()))
    }
  })

  it('score on launch date equals baseScore plus the single launch-day gain', () => {
    for (const r of RIVALS) {
      const expected =
        r.baseScore + rivalDailyGain(r.seed, daysSinceEpoch(LAUNCH_DATE))
      expect(rivalScore(r, LAUNCH_DATE)).toBe(expected)
    }
  })

  it('two players on the same date see identical rival scores (Req 5.3)', () => {
    const a = RIVALS.map((r) => rivalScore(r, '2026-10-31'))
    const b = RIVALS.map((r) => rivalScore(r, '2026-10-31'))
    expect(a).toEqual(b)
  })

  it('score includes exactly one gain per day since launch', () => {
    const r = RIVALS[0]
    const launch = daysSinceEpoch(LAUNCH_DATE)
    const target = daysSinceEpoch('2026-10-05') // 4 days after launch
    let expected = r.baseScore
    for (let d = launch; d <= target; d++) {
      expected += rivalDailyGain(r.seed, d)
    }
    expect(rivalScore(r, '2026-10-05')).toBe(expected)
  })
})

// ---------------------------------------------------------------------------
// buildLeaderboard
// ---------------------------------------------------------------------------

describe('buildLeaderboard', () => {
  it('returns exactly 5 rows in topFive (Req 5.1)', () => {
    const { topFive } = buildLeaderboard(0)
    expect(topFive).toHaveLength(5)
  })

  it('rows are sorted by score descending', () => {
    const { topFive } = buildLeaderboard(999) // player clearly wins
    const scores = topFive.map((r) => r.score)
    expect([...scores].sort((a, b) => b - a)).toEqual(scores)
  })

  it('ranks are 1..5 for topFive', () => {
    const { topFive } = buildLeaderboard(0)
    expect(topFive.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5])
  })

  it('includes the player in top 5 when they qualify (Req 5.1)', () => {
    const { topFive, playerRow } = buildLeaderboard(100_000)
    expect(topFive.some((r) => r.isPlayer)).toBe(true)
    expect(playerRow).toBeNull()
  })

  it('pins the player below the list with their real rank when outside top 5 (Req 5.2)', () => {
    const { topFive, playerRow } = buildLeaderboard(0) // 0 points, 5 rivals above
    expect(topFive.some((r) => r.isPlayer)).toBe(false)
    expect(playerRow).not.toBeNull()
    expect(playerRow!.isPlayer).toBe(true)
    expect(playerRow!.rank).toBe(6)
  })

  it('player rank reflects their score position among rivals', () => {
    // Compute rival scores for today and find where 30 points would place us
    const scores = RIVALS.map((r) => rivalScore(r)).sort((a, b) => b - a)
    const above = scores.filter((s) => s > 30).length
    const { playerRow } = buildLeaderboard(30)
    // rank = number of rivals strictly above + 1 (assuming no exact ties)
    expect(playerRow!.rank).toBe(above + 1)
  })
})
