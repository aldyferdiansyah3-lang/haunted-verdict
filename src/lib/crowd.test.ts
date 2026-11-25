import { describe, it, expect } from 'vitest'
import { baselineSplit, toPercents, SeededCrowdProvider } from './crowd'
import { DILEMMAS } from '../data/dilemmas'

// ---------------------------------------------------------------------------
// baselineSplit — stability (Req 8.1) and band (Req 8.2)
// ---------------------------------------------------------------------------

describe('baselineSplit', () => {
  it('is stable — same ID always returns the same split (Req 8.1)', () => {
    for (const d of DILEMMAS) {
      expect(baselineSplit(d.id)).toEqual(baselineSplit(d.id))
    }
  })

  it('both sides hold 35–65 % of baseline votes for every dilemma (Req 8.2)', () => {
    for (const d of DILEMMAS) {
      const { votesA, votesB } = baselineSplit(d.id)
      const total = votesA + votesB
      const shareA = votesA / total
      const shareB = votesB / total
      expect(shareA).toBeGreaterThanOrEqual(0.35)
      expect(shareA).toBeLessThanOrEqual(0.65)
      expect(shareB).toBeGreaterThanOrEqual(0.35)
      expect(shareB).toBeLessThanOrEqual(0.65)
    }
  })

  it('total votes are in the expected pool range (900–2401)', () => {
    for (const d of DILEMMAS) {
      const { votesA, votesB } = baselineSplit(d.id)
      const total = votesA + votesB
      expect(total).toBeGreaterThanOrEqual(900)
      expect(total).toBeLessThanOrEqual(2401)
    }
  })

  it('different IDs produce mostly distinct splits (uniqueness sanity)', () => {
    const keys = DILEMMAS.map((d) => {
      const { votesA, votesB } = baselineSplit(d.id)
      return `${votesA}:${votesB}`
    })
    expect(new Set(keys).size).toBeGreaterThan(40)
  })
})

// ---------------------------------------------------------------------------
// toPercents — integers summing to 100 (Requirement 3.5)
// ---------------------------------------------------------------------------

describe('toPercents', () => {
  it('50/50 split returns [50, 50]', () => {
    expect(toPercents(100, 100)).toEqual([50, 50])
  })

  it('sums to exactly 100 for every dilemma baseline (Req 3.5)', () => {
    for (const d of DILEMMAS) {
      const { votesA, votesB } = baselineSplit(d.id)
      const [pA, pB] = toPercents(votesA, votesB)
      expect(pA + pB).toBe(100)
    }
  })

  it('sums to exactly 100 after a player vote is added', () => {
    for (const d of DILEMMAS) {
      const { votesA, votesB } = baselineSplit(d.id)
      const [pA, pB] = toPercents(votesA + 1, votesB)
      expect(pA + pB).toBe(100)
      const [pA2, pB2] = toPercents(votesA, votesB + 1)
      expect(pA2 + pB2).toBe(100)
    }
  })

  it('both values are non-negative integers in [0, 100]', () => {
    const [pA, pB] = toPercents(333, 667)
    expect(Number.isInteger(pA)).toBe(true)
    expect(Number.isInteger(pB)).toBe(true)
    expect(pA).toBeGreaterThanOrEqual(0)
    expect(pB).toBeGreaterThanOrEqual(0)
  })

  it('handles zero total gracefully (returns 50/50)', () => {
    expect(toPercents(0, 0)).toEqual([50, 50])
  })
})

// ---------------------------------------------------------------------------
// SeededCrowdProvider (Requirement 8.3)
// ---------------------------------------------------------------------------

describe('SeededCrowdProvider', () => {
  const provider = new SeededCrowdProvider()

  it('getSplit returns the same split as baselineSplit (Req 8.1)', () => {
    for (const d of DILEMMAS) {
      expect(provider.getSplit(d.id)).toEqual(baselineSplit(d.id))
    }
  })

  it('addVote for A increments votesA by 1 and leaves votesB unchanged', () => {
    const base = provider.getSplit('hv-001')
    const after = provider.addVote('hv-001', 'A')
    expect(after.votesA).toBe(base.votesA + 1)
    expect(after.votesB).toBe(base.votesB)
  })

  it('addVote for B increments votesB by 1 and leaves votesA unchanged', () => {
    const base = provider.getSplit('hv-001')
    const after = provider.addVote('hv-001', 'B')
    expect(after.votesA).toBe(base.votesA)
    expect(after.votesB).toBe(base.votesB + 1)
  })

  it('addVote does not mutate the baseline (non-destructive)', () => {
    const before = provider.getSplit('hv-010')
    provider.addVote('hv-010', 'A')
    provider.addVote('hv-010', 'B')
    expect(provider.getSplit('hv-010')).toEqual(before)
  })
})
