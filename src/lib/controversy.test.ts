/**
 * Unit tests — Verdi's Controversy Tell (Requirement 12.1)
 *
 * The tell must be a function of the crowd's DIVIDEDNESS only: swapping the
 * two sides can never change the whisper (the leading side stays secret),
 * and no whisper may contain a digit or a percent sign.
 */

import { describe, it, expect } from 'vitest'
import {
  controversyLevel,
  controversyWhisper,
  CONTROVERSY_WHISPERS,
} from './controversy'

describe('controversyLevel', () => {
  it('classifies margins into the four bands', () => {
    expect(controversyLevel({ votesA: 52, votesB: 48 })).toBe('dead-heat')
    expect(controversyLevel({ votesA: 60, votesB: 40 })).toBe('divided')
    expect(controversyLevel({ votesA: 70, votesB: 30 })).toBe('leaning')
    expect(controversyLevel({ votesA: 80, votesB: 20 })).toBe('consensus')
  })

  it('is side-symmetric: swapping A and B never changes the level', () => {
    for (const [a, b] of [
      [51, 49],
      [63, 37],
      [88, 12],
      [50, 50],
    ] as const) {
      expect(controversyLevel({ votesA: a, votesB: b })).toBe(
        controversyLevel({ votesA: b, votesB: a }),
      )
    }
  })

  it('handles an empty split without crashing', () => {
    expect(controversyLevel({ votesA: 0, votesB: 0 })).toBe('divided')
  })
})

describe('controversyWhisper', () => {
  it('never leaks numbers or percentages', () => {
    for (const whisper of Object.values(CONTROVERSY_WHISPERS)) {
      expect(whisper).not.toMatch(/\d/)
      expect(whisper).not.toContain('%')
    }
  })

  it('never names a leading side', () => {
    for (const whisper of Object.values(CONTROVERSY_WHISPERS)) {
      expect(whisper.toLowerCase()).not.toMatch(/option a|option b|side a|side b/)
    }
  })

  it('is side-symmetric for arbitrary splits', () => {
    for (const [a, b] of [
      [620, 380],
      [350, 650],
      [1000, 0],
      [501, 499],
    ] as const) {
      expect(controversyWhisper({ votesA: a, votesB: b })).toBe(
        controversyWhisper({ votesA: b, votesB: a }),
      )
    }
  })
})
