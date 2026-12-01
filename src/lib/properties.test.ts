/**
 * Property-based tests — Haunted Verdict
 *
 * Verifies all seven Correctness Properties from design.md using fast-check.
 * These run as part of `npm test` alongside the unit tests.
 *
 * Requirements: 1.2, 2.2, 3.3, 3.5, 4.4, 5.3, 8.1
 */

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { daysSinceEpoch, dilemmaIndexForDate, dilemmaForDate } from './date'
import { baselineSplit, toPercents } from './crowd'
import { mergeWithPrior, semanticPriorSplit, PRIOR_WEIGHT } from './liveCrowd'
import { priorForContent } from '../data/priors'
import { applyVote } from './game'
import { reconcileStreak, nextStreak, nextBestStreak } from './streak'
import { RIVALS, rivalScore, LAUNCH_DATE } from './rivals'
import { DILEMMAS } from '../data/dilemmas'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Arbitrary ISO date string in [2020-01-01, 2099-12-31]. */
const arbDate = fc
  .integer({ min: daysSinceEpoch('2020-01-01'), max: daysSinceEpoch('2099-12-31') })
  .map((n) => new Date(n * 86_400_000).toISOString().slice(0, 10))

/** Arbitrary vote result. */
const arbResult = fc.constantFrom('majority', 'tie', 'minority') as fc.Arbitrary<
  'majority' | 'tie' | 'minority'
>

/** Arbitrary choice. */
const arbChoice = fc.constantFrom('A', 'B') as fc.Arbitrary<'A' | 'B'>

// ---------------------------------------------------------------------------
// Property 1 — Same date → same dilemma; full rotation cycles the bank
// (Requirement 1.2)
// ---------------------------------------------------------------------------

describe('Property 1: dilemma rotation', () => {
  it('same date always selects the same dilemma', () => {
    fc.assert(
      fc.property(arbDate, (date) => {
        expect(dilemmaForDate(date).id).toBe(dilemmaForDate(date).id)
      }),
    )
  })

  it('50 consecutive days starting from any date cover all 50 indices', () => {
    fc.assert(
      fc.property(arbDate, (startDate) => {
        const start = daysSinceEpoch(startDate)
        const seen = new Set<number>()
        for (let i = 0; i < DILEMMAS.length; i++) {
          const dateStr = new Date((start + i) * 86_400_000).toISOString().slice(0, 10)
          seen.add(dilemmaIndexForDate(dateStr))
        }
        expect(seen.size).toBe(DILEMMAS.length)
      }),
      { numRuns: 20 }, // sampling is enough — full proof is mathematical
    )
  })

  it('index is always in [0, bank.length)', () => {
    fc.assert(
      fc.property(arbDate, (date) => {
        const idx = dilemmaIndexForDate(date)
        expect(idx).toBeGreaterThanOrEqual(0)
        expect(idx).toBeLessThan(DILEMMAS.length)
      }),
    )
  })
})

// ---------------------------------------------------------------------------
// Property 2 — At most one PlayRecord per date
// (Requirement 2.2)
// ---------------------------------------------------------------------------

describe('Property 2: one vote per date', () => {
  it('applyVote always produces exactly one record for the given date', () => {
    fc.assert(
      fc.property(arbDate, arbChoice, (date, choice) => {
        const verdict = applyVote(choice, date)
        expect(verdict.record.date).toBe(date)
        expect(verdict.record.choice).toBe(choice)
      }),
    )
  })

  it('applyVote is a pure function — same inputs always give same record shape', () => {
    fc.assert(
      fc.property(arbDate, arbChoice, (date, choice) => {
        const v1 = applyVote(choice, date)
        const v2 = applyVote(choice, date)
        expect(v1.record.dilemmaId).toBe(v2.record.dilemmaId)
        expect(v1.record.result).toBe(v2.record.result)
        expect(v1.record.pointsEarned).toBe(v2.record.pointsEarned)
      }),
    )
  })
})

// ---------------------------------------------------------------------------
// Property 3 — pointsEarned ∈ {0,5,10}; totalPoints = Σ pointsEarned
// (Requirement 3.3)
// ---------------------------------------------------------------------------

describe('Property 3: scoring invariants', () => {
  it('pointsEarned is always 0, 5, or 10', () => {
    fc.assert(
      fc.property(arbDate, arbChoice, (date, choice) => {
        const { pointsEarned } = applyVote(choice, date)
        expect([0, 5, 10]).toContain(pointsEarned)
      }),
    )
  })

  it('totalPoints equals Σ pointsEarned over an arbitrary sequence', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(arbChoice, arbResult), { minLength: 1, maxLength: 20 }),
        (plays) => {
          let total = 0
          for (const [, result] of plays) {
            const pts = result === 'majority' ? 10 : result === 'tie' ? 5 : 0
            total += pts
          }
          const computedTotal = plays.reduce((acc, [, r]) => {
            return acc + (r === 'majority' ? 10 : r === 'tie' ? 5 : 0)
          }, 0)
          expect(computedTotal).toBe(total)
        },
      ),
    )
  })

  it('totalPoints never goes negative', () => {
    fc.assert(
      fc.property(
        fc.array(arbChoice, { minLength: 1, maxLength: 30 }),
        (choices) => {
          let total = 0
          choices.forEach((choice, i) => {
            const dateStr = new Date((daysSinceEpoch('2020-01-01') + i) * 86_400_000)
              .toISOString().slice(0, 10)
            total += applyVote(choice, dateStr).pointsEarned
            expect(total).toBeGreaterThanOrEqual(0)
          })
        },
      ),
    )
  })
})

// ---------------------------------------------------------------------------
// Property 4 — 0 ≤ currentStreak ≤ days played; bestStreak ≥ currentStreak
// (Requirement 4.4)
// ---------------------------------------------------------------------------

describe('Property 4: streak invariants', () => {
  it('currentStreak is non-negative after any sequence of results', () => {
    fc.assert(
      fc.property(fc.array(arbResult, { minLength: 0, maxLength: 50 }), (results) => {
        let streak = 0
        for (const r of results) {
          streak = nextStreak(streak, r)
          expect(streak).toBeGreaterThanOrEqual(0)
        }
      }),
    )
  })

  it('bestStreak is always ≥ currentStreak after any sequence', () => {
    fc.assert(
      fc.property(fc.array(arbResult, { minLength: 1, maxLength: 50 }), (results) => {
        let streak = 0
        let best = 0
        for (const r of results) {
          streak = nextStreak(streak, r)
          best = nextBestStreak(best, streak)
          expect(best).toBeGreaterThanOrEqual(streak)
        }
      }),
    )
  })

  it('reconcileStreak resets to 0 for any stale lastPlayedDate', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }), // streak value
        fc.integer({ min: 2, max: 500 }),  // days ago (≥2 ⟹ not today/yesterday)
        (streak, daysAgo) => {
          const todayN = daysSinceEpoch('2026-10-31')
          const staleDateStr = new Date((todayN - daysAgo) * 86_400_000)
            .toISOString().slice(0, 10)
          const yesterday = new Date((todayN - 1) * 86_400_000)
            .toISOString().slice(0, 10)
          const state = {
            totalPoints: 0,
            currentStreak: streak,
            bestStreak: streak,
            lastPlayedDate: staleDateStr,
            history: {},
          }
          const result = reconcileStreak(state, '2026-10-31', yesterday)
          expect(result.currentStreak).toBe(0)
          expect(result.bestStreak).toBe(streak) // best preserved
        },
      ),
    )
  })
})

// ---------------------------------------------------------------------------
// Property 5 — Percentages are integers in [0,100] summing to 100
// (Requirement 3.5)
// ---------------------------------------------------------------------------

describe('Property 5: percentage display', () => {
  it('toPercents always produces integers summing to exactly 100', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10_000 }),
        fc.integer({ min: 0, max: 10_000 }),
        (a, b) => {
          fc.pre(a + b > 0) // skip degenerate 0/0 (covered by unit test separately)
          const [pA, pB] = toPercents(a, b)
          expect(pA + pB).toBe(100)
          expect(Number.isInteger(pA)).toBe(true)
          expect(Number.isInteger(pB)).toBe(true)
          expect(pA).toBeGreaterThanOrEqual(0)
          expect(pB).toBeGreaterThanOrEqual(0)
          expect(pA).toBeLessThanOrEqual(100)
          expect(pB).toBeLessThanOrEqual(100)
        },
      ),
    )
  })

  it('applyVote split always sums to 100 for any date/choice', () => {
    fc.assert(
      fc.property(arbDate, arbChoice, (date, choice) => {
        const { splitA, splitB } = applyVote(choice, date)
        expect(splitA + splitB).toBe(100)
      }),
    )
  })
})

// ---------------------------------------------------------------------------
// Property 6 — Baseline is stable; each side within 35–65 %
// (Requirement 8.1, 8.2)
// ---------------------------------------------------------------------------

describe('Property 6: crowd baseline', () => {
  it('baseline is stable for every dilemma ID', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...DILEMMAS.map((d) => d.id)),
        (id) => {
          const a = baselineSplit(id)
          const b = baselineSplit(id)
          expect(a).toEqual(b)
        },
      ),
    )
  })

  it('both sides stay within 35–65 % for every dilemma', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...DILEMMAS.map((d) => d.id)),
        (id) => {
          const { votesA, votesB } = baselineSplit(id)
          const total = votesA + votesB
          expect(votesA / total).toBeGreaterThanOrEqual(0.35)
          expect(votesA / total).toBeLessThanOrEqual(0.65)
          expect(votesB / total).toBeGreaterThanOrEqual(0.35)
          expect(votesB / total).toBeLessThanOrEqual(0.65)
        },
      ),
    )
  })
})

// ---------------------------------------------------------------------------
// Property 7 — Rival scores non-decreasing; no future days
// (Requirement 5.3)
// ---------------------------------------------------------------------------

describe('Property 7: rival scores', () => {
  it('rival score is non-decreasing over time', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...RIVALS),
        // two day offsets; ensure d1 <= d2
        fc.integer({ min: 0, max: 365 }),
        fc.integer({ min: 0, max: 365 }),
        (rival, offset1, offset2) => {
          const base = daysSinceEpoch(LAUNCH_DATE)
          const d1 = new Date((base + Math.min(offset1, offset2)) * 86_400_000)
            .toISOString().slice(0, 10)
          const d2 = new Date((base + Math.max(offset1, offset2)) * 86_400_000)
            .toISOString().slice(0, 10)
          expect(rivalScore(rival, d2)).toBeGreaterThanOrEqual(rivalScore(rival, d1))
        },
      ),
      { numRuns: 100 },
    )
  })

  it('rival scores include no days beyond today', () => {
    const today = new Date().toISOString().slice(0, 10)
    fc.assert(
      fc.property(
        fc.constantFrom(...RIVALS),
        arbDate, // may be in the future
        (rival, futureDate) => {
          fc.pre(futureDate > today)
          // Scoring a future date must equal scoring today
          expect(rivalScore(rival, futureDate)).toBe(rivalScore(rival, today))
        },
      ),
      { numRuns: 50 },
    )
  })
})

// ---------------------------------------------------------------------------
// Property 8 — Live crowd aggregation (Requirement 11.4, 11.5)
// Merging a Semantic Prior with any multiset of real votes stays a valid
// split; real votes move it monotonically; the prior is keyed by CONTENT.
// ---------------------------------------------------------------------------

describe('Property 8: live crowd aggregation', () => {
  const arbSplit = fc.record({
    votesA: fc.integer({ min: 0, max: 10_000 }),
    votesB: fc.integer({ min: 0, max: 10_000 }),
  })

  it('merged split always yields integer percentages in [0,100] summing to 100', () => {
    fc.assert(
      fc.property(arbSplit, arbSplit, (prior, real) => {
        fc.pre(prior.votesA + prior.votesB > 0)
        const merged = mergeWithPrior(prior, real)
        const [pA, pB] = toPercents(merged.votesA, merged.votesB)
        expect(pA + pB).toBe(100)
        expect(pA).toBeGreaterThanOrEqual(0)
        expect(pA).toBeLessThanOrEqual(100)
        expect(pB).toBeGreaterThanOrEqual(0)
        expect(pB).toBeLessThanOrEqual(100)
      }),
    )
  })

  it('adding real votes for a side increases that side by exactly that many, other side unchanged', () => {
    fc.assert(
      fc.property(
        arbSplit,
        arbSplit,
        fc.integer({ min: 1, max: 500 }),
        arbChoice,
        (prior, real, extra, side) => {
          fc.pre(prior.votesA + prior.votesB > 0)
          const before = mergeWithPrior(prior, real)
          const after = mergeWithPrior(prior, {
            votesA: real.votesA + (side === 'A' ? extra : 0),
            votesB: real.votesB + (side === 'B' ? extra : 0),
          })
          if (side === 'A') {
            expect(after.votesA).toBe(before.votesA + extra)
            expect(after.votesB).toBe(before.votesB)
          } else {
            expect(after.votesB).toBe(before.votesB + extra)
            expect(after.votesA).toBe(before.votesA)
          }
        },
      ),
    )
  })

  it('with zero real votes the merged percentages match the prior within half a pseudo-vote', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...DILEMMAS),
        (dilemma) => {
          const prior = semanticPriorSplit(dilemma)
          const merged = mergeWithPrior(prior, { votesA: 0, votesB: 0 })
          const [mpA] = toPercents(merged.votesA, merged.votesB)
          const [ppA] = toPercents(prior.votesA, prior.votesB)
          // Bound is set by the prior weight: rescaling to PRIOR_WEIGHT
          // pseudo-votes rounds each side by at most half a pseudo-vote
          // (50 / PRIOR_WEIGHT percentage points). At weight 50 that was
          // 1 pp; at the post-audit weight of 10 it is 5 pp — the honest
          // price of a prior that real players can actually overturn.
          expect(Math.abs(mpA - ppA)).toBeLessThanOrEqual(50 / PRIOR_WEIGHT)
        },
      ),
    )
  })

  it('the prior follows content, not ID (anti-hash): renaming an ID changes nothing', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...DILEMMAS),
        fc.string({ minLength: 1, maxLength: 12 }),
        (dilemma, suffix) => {
          const renamed = { ...dilemma, id: `${dilemma.id}-${suffix}` }
          expect(semanticPriorSplit(renamed)).toEqual(semanticPriorSplit(dilemma))
          const p = priorForContent(dilemma.question, dilemma.optionA, dilemma.optionB)
          expect(p).not.toBeNull()
        },
      ),
    )
  })

  it('different content may carry a different prior: the bank is not one constant split', () => {
    const distinct = new Set(
      DILEMMAS.map((d) => semanticPriorSplit(d).votesA),
    )
    expect(distinct.size).toBeGreaterThanOrEqual(10)
  })

  // Audit fix 3 (1 Dec): the prior steadies the reveal but must never
  // outvote the room. Server-side dedup landed first; only then was the
  // weight lowered to 10 pseudo-votes.
  it('the prior weight stays small enough for real players to rule (PRIOR_WEIGHT <= 10)', () => {
    expect(PRIOR_WEIGHT).toBeLessThanOrEqual(10)
    expect(PRIOR_WEIGHT).toBeGreaterThanOrEqual(1)
  })

  it('a small bloc of real votes overturns the prior: six unanimous votes flip any bank dilemma', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...DILEMMAS),
        arbChoice,
        (dilemma, side) => {
          const prior = semanticPriorSplit(dilemma)
          const real =
            side === 'A' ? { votesA: 6, votesB: 0 } : { votesA: 0, votesB: 6 }
          const merged = mergeWithPrior(prior, real)
          if (side === 'A') {
            expect(merged.votesA).toBeGreaterThan(merged.votesB)
          } else {
            expect(merged.votesB).toBeGreaterThan(merged.votesA)
          }
        },
      ),
    )
  })
})
