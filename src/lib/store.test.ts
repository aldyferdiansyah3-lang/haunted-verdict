import { describe, it, expect, beforeEach, vi } from 'vitest'
import { freshState, loadState, saveState, recordPlay } from './store'
import type { PlayRecord } from '../types'

// Mock localStorage
const mockStorage: Record<string, string> = {}
beforeEach(() => {
  Object.keys(mockStorage).forEach((k) => delete mockStorage[k])
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => mockStorage[key] ?? null,
    setItem: (key: string, value: string) => { mockStorage[key] = value },
    removeItem: (key: string) => { delete mockStorage[key] },
    clear: () => { Object.keys(mockStorage).forEach((k) => delete mockStorage[k]) },
  })
})

const makeRecord = (overrides: Partial<PlayRecord> = {}): PlayRecord => ({
  date: '2026-10-31',
  dilemmaId: 'hv-001',
  choice: 'A',
  result: 'majority',
  pointsEarned: 10,
  splitA: 55,
  splitB: 45,
  ...overrides,
})

describe('freshState', () => {
  it('returns zero values and empty history', () => {
    const s = freshState()
    expect(s.totalPoints).toBe(0)
    expect(s.currentStreak).toBe(0)
    expect(s.bestStreak).toBe(0)
    expect(s.lastPlayedDate).toBeNull()
    expect(s.history).toEqual({})
  })
})

describe('loadState', () => {
  it('returns fresh state when localStorage is empty (Req 7.3)', () => {
    expect(loadState()).toEqual(freshState())
  })

  it('restores saved state exactly (Req 7.2)', () => {
    const today = new Date().toISOString().slice(0, 10)
    const state = {
      ...freshState(),
      totalPoints: 30,
      currentStreak: 2,
      lastPlayedDate: today,
    }
    localStorage.setItem('haunted-verdict-v1', JSON.stringify(state))
    expect(loadState()).toEqual(state)
  })

  it('returns fresh state on malformed JSON (Req 7.3)', () => {
    localStorage.setItem('haunted-verdict-v1', 'not-json')
    expect(loadState()).toEqual(freshState())
  })

  it('returns fresh state when required fields are missing (Req 7.3)', () => {
    localStorage.setItem('haunted-verdict-v1', JSON.stringify({ foo: 'bar' }))
    expect(loadState()).toEqual(freshState())
  })

  it('returns fresh state when a PlayRecord has wrong types (Req 7.3)', () => {
    const corrupt = { ...freshState(), history: { '2026-10-31': { date: 123 } } }
    localStorage.setItem('haunted-verdict-v1', JSON.stringify(corrupt))
    expect(loadState()).toEqual(freshState())
  })
})

describe('saveState / loadState round-trip', () => {
  it('persists and restores a full PlayerState (Req 7.1 & 7.2)', () => {
    const today = new Date().toISOString().slice(0, 10)
    const record = makeRecord({ date: today })
    const state = {
      totalPoints: 10,
      currentStreak: 1,
      bestStreak: 1,
      lastPlayedDate: today,
      history: { [today]: record },
    }
    saveState(state)
    expect(loadState()).toEqual(state)
  })
})

describe('recordPlay', () => {
  it('adds a majority record, awards 10 pts, increments streak', () => {
    const result = recordPlay(makeRecord())
    expect(result.totalPoints).toBe(10)
    expect(result.currentStreak).toBe(1)
    expect(result.bestStreak).toBe(1)
    expect(result.lastPlayedDate).toBe('2026-10-31')
    expect(result.history['2026-10-31']).toBeDefined()
  })

  it('awards 5 pts and keeps streak on a tie', () => {
    const result = recordPlay(makeRecord({ result: 'tie', pointsEarned: 5 }))
    expect(result.totalPoints).toBe(5)
    expect(result.currentStreak).toBe(0) // was 0, tie keeps it
  })

  it('awards 0 pts and resets streak on a minority call', () => {
    recordPlay(makeRecord({ date: '2026-10-30' })) // builds streak to 1
    const result = recordPlay(
      makeRecord({ date: '2026-10-31', result: 'minority', pointsEarned: 0 }),
    )
    expect(result.totalPoints).toBe(10) // only the first day
    expect(result.currentStreak).toBe(0)
    expect(result.bestStreak).toBe(1) // best preserved
  })

  it('is a no-op on a duplicate date (Req 2.4)', () => {
    recordPlay(makeRecord())
    const second = recordPlay(makeRecord({ pointsEarned: 10 }))
    expect(second.totalPoints).toBe(10) // not 20
  })

  it('never reduces totalPoints below 0', () => {
    const result = recordPlay(makeRecord({ result: 'minority', pointsEarned: 0 }))
    expect(result.totalPoints).toBeGreaterThanOrEqual(0)
  })
})
