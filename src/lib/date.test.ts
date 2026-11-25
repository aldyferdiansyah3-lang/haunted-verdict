import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  utcToday,
  utcYesterday,
  daysSinceEpoch,
  dilemmaIndexForDate,
  dilemmaForDate,
  msUntilNextMidnightUTC,
  formatCountdown,
} from './date'
import { DILEMMAS } from '../data/dilemmas'

// ---------------------------------------------------------------------------
// daysSinceEpoch
// ---------------------------------------------------------------------------
describe('daysSinceEpoch', () => {
  it('returns 0 for the Unix epoch', () => {
    expect(daysSinceEpoch('1970-01-01')).toBe(0)
  })

  it('returns 1 for 1970-01-02', () => {
    expect(daysSinceEpoch('1970-01-02')).toBe(1)
  })

  it('returns 365 for 1971-01-01 (1970 is not a leap year)', () => {
    expect(daysSinceEpoch('1971-01-01')).toBe(365)
  })

  it('consecutive dates differ by exactly 1', () => {
    expect(daysSinceEpoch('2026-10-31') - daysSinceEpoch('2026-10-30')).toBe(1)
  })
})

// ---------------------------------------------------------------------------
// dilemmaIndexForDate — rotation determinism (Requirement 1.2)
// ---------------------------------------------------------------------------
describe('dilemmaIndexForDate', () => {
  it('always returns a valid index into DILEMMAS', () => {
    const dates = ['2026-10-31', '2024-02-29', '1970-01-01', '2099-12-31']
    for (const d of dates) {
      const idx = dilemmaIndexForDate(d)
      expect(idx).toBeGreaterThanOrEqual(0)
      expect(idx).toBeLessThan(DILEMMAS.length)
    }
  })

  it('is deterministic — same date always gives same index (Req 1.2)', () => {
    expect(dilemmaIndexForDate('2026-10-31')).toBe(dilemmaIndexForDate('2026-10-31'))
  })

  it('rotates through the full bank before repeating (Req 1.2)', () => {
    // Starting from epoch, every index 0..49 appears within first 50 days
    const seen = new Set<number>()
    for (let i = 0; i < DILEMMAS.length; i++) {
      const ms = i * 86_400_000
      const dateStr = new Date(ms).toISOString().slice(0, 10)
      seen.add(dilemmaIndexForDate(dateStr))
    }
    expect(seen.size).toBe(DILEMMAS.length)
  })

  it('day 50 wraps back to the same index as day 0 (Req 1.2)', () => {
    expect(dilemmaIndexForDate('1970-01-01')).toBe(
      dilemmaIndexForDate('1970-02-20'), // day 50
    )
  })
})

// ---------------------------------------------------------------------------
// dilemmaForDate
// ---------------------------------------------------------------------------
describe('dilemmaForDate', () => {
  it('returns a Dilemma with the correct shape', () => {
    const d = dilemmaForDate('2026-10-31')
    expect(d).toHaveProperty('id')
    expect(d).toHaveProperty('question')
    expect(d).toHaveProperty('optionA')
    expect(d).toHaveProperty('optionB')
    expect(d.id).toMatch(/^hv-\d{3}$/)
  })

  it('two devices on the same UTC date get the same dilemma (Req 1.3)', () => {
    const a = dilemmaForDate('2026-10-31')
    const b = dilemmaForDate('2026-10-31')
    expect(a.id).toBe(b.id)
  })
})

// ---------------------------------------------------------------------------
// utcToday / utcYesterday
// ---------------------------------------------------------------------------
describe('utcToday and utcYesterday', () => {
  beforeEach(() => {
    // Fix "now" to 2026-10-31T12:00:00Z
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-31T12:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('utcToday returns the current UTC date string', () => {
    expect(utcToday()).toBe('2026-10-31')
  })

  it('utcYesterday returns the previous UTC date string', () => {
    expect(utcYesterday()).toBe('2026-10-30')
  })
})

// ---------------------------------------------------------------------------
// msUntilNextMidnightUTC (Requirement 1.4)
// ---------------------------------------------------------------------------
describe('msUntilNextMidnightUTC', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('returns ~86400000 at exactly midnight UTC', () => {
    vi.setSystemTime(new Date('2026-10-31T00:00:00.000Z'))
    expect(msUntilNextMidnightUTC()).toBe(86_400_000)
  })

  it('returns ~1 second before the next midnight', () => {
    vi.setSystemTime(new Date('2026-10-31T23:59:59.000Z'))
    expect(msUntilNextMidnightUTC()).toBe(1000)
  })

  it('is always > 0 and <= 86400000', () => {
    vi.setSystemTime(new Date('2026-10-31T12:34:56.789Z'))
    const ms = msUntilNextMidnightUTC()
    expect(ms).toBeGreaterThan(0)
    expect(ms).toBeLessThanOrEqual(86_400_000)
  })
})

// ---------------------------------------------------------------------------
// formatCountdown
// ---------------------------------------------------------------------------
describe('formatCountdown', () => {
  it('formats zero as 00:00:00', () => {
    expect(formatCountdown(0)).toBe('00:00:00')
  })

  it('formats 1 hour as 01:00:00', () => {
    expect(formatCountdown(3_600_000)).toBe('01:00:00')
  })

  it('formats 1h 2m 3s correctly', () => {
    expect(formatCountdown((3600 + 123) * 1000)).toBe('01:02:03')
  })

  it('clamps negative input to 00:00:00', () => {
    expect(formatCountdown(-5000)).toBe('00:00:00')
  })
})
