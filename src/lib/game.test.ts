import { describe, it, expect } from 'vitest'
import { applyVote, alreadyVotedToday, todayRecord } from './game'
import { baselineSplit, toPercents } from './crowd'
import { dilemmaIndexForDate } from './date'
import { DILEMMAS } from '../data/dilemmas'

const DATE = '2026-10-31'

function dilemmaForDate(d: string) {
  return DILEMMAS[dilemmaIndexForDate(d)]
}

describe('applyVote — scoring (Req 3.2, 3.3, 3.4)', () => {
  it('awards 10 pts for a majority call', () => {
    const dilemma = dilemmaForDate(DATE)
    const base = baselineSplit(dilemma.id)
    // Choose whichever side has more baseline votes
    const choice = base.votesA >= base.votesB ? 'A' : 'B'
    const verdict = applyVote(choice, DATE)
    expect(verdict.pointsEarned).toBe(10)
    expect(verdict.result).toBe('majority')
  })

  it('awards 0 pts for a minority call', () => {
    const dilemma = dilemmaForDate(DATE)
    const base = baselineSplit(dilemma.id)
    const choice = base.votesA < base.votesB ? 'A' : 'B'
    const verdict = applyVote(choice, DATE)
    expect(verdict.pointsEarned).toBe(0)
    expect(verdict.result).toBe('minority')
  })

  it('pointsEarned is always in {0, 5, 10}', () => {
    for (const d of DILEMMAS) {
      // find a date that maps to this dilemma
      const idx = DILEMMAS.indexOf(d)
      const ms = idx * 86_400_000
      const dateStr = new Date(ms).toISOString().slice(0, 10)
      const vA = applyVote('A', dateStr)
      const vB = applyVote('B', dateStr)
      expect([0, 5, 10]).toContain(vA.pointsEarned)
      expect([0, 5, 10]).toContain(vB.pointsEarned)
    }
  })
})

describe('applyVote — split percentages (Req 3.5)', () => {
  it('splitA + splitB === 100', () => {
    const v = applyVote('A', DATE)
    expect(v.splitA + v.splitB).toBe(100)
  })

  it('both values are integers in [0, 100]', () => {
    const v = applyVote('B', DATE)
    expect(Number.isInteger(v.splitA)).toBe(true)
    expect(Number.isInteger(v.splitB)).toBe(true)
    expect(v.splitA).toBeGreaterThanOrEqual(0)
    expect(v.splitB).toBeGreaterThanOrEqual(0)
    expect(v.splitA).toBeLessThanOrEqual(100)
    expect(v.splitB).toBeLessThanOrEqual(100)
  })

  it('percentages are consistent with votes including player vote (Req 3.1)', () => {
    const dilemma = dilemmaForDate(DATE)
    const base = baselineSplit(dilemma.id)
    const [expA, expB] = toPercents(base.votesA + 1, base.votesB)
    const v = applyVote('A', DATE)
    expect(v.splitA).toBe(expA)
    expect(v.splitB).toBe(expB)
  })
})

describe('applyVote — record fields (Req 2.2)', () => {
  it('record has the correct date, dilemmaId, and choice', () => {
    const v = applyVote('A', DATE)
    expect(v.record.date).toBe(DATE)
    expect(v.record.dilemmaId).toBe(dilemmaForDate(DATE).id)
    expect(v.record.choice).toBe('A')
  })

  it('record splitA and splitB match the returned split', () => {
    const v = applyVote('B', DATE)
    expect(v.record.splitA).toBe(v.splitA)
    expect(v.record.splitB).toBe(v.splitB)
  })
})

describe('alreadyVotedToday (Req 2.3, 2.4)', () => {
  it('returns false when history is empty', () => {
    expect(alreadyVotedToday({}, DATE)).toBe(false)
  })

  it('returns true when a record exists for today', () => {
    const v = applyVote('A', DATE)
    expect(alreadyVotedToday({ [DATE]: v.record }, DATE)).toBe(true)
  })

  it('returns false for a different date', () => {
    const v = applyVote('A', DATE)
    expect(alreadyVotedToday({ [DATE]: v.record }, '2026-11-01')).toBe(false)
  })
})

describe('todayRecord', () => {
  it('returns null when no record exists', () => {
    expect(todayRecord({}, DATE)).toBeNull()
  })

  it('returns the record for today', () => {
    const v = applyVote('A', DATE)
    expect(todayRecord({ [DATE]: v.record }, DATE)).toEqual(v.record)
  })
})
