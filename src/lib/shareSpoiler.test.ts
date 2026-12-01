/**
 * Unit tests — Spoiler-free share (Requirement 12.4)
 *
 * The spoiler-free text must carry the player's result WITHOUT leaking the
 * dilemma: no question, no option text, no percentages, no chosen side.
 */

import { describe, it, expect } from 'vitest'
import { buildSpoilerFreeShareText } from './share'
import { DILEMMAS } from '../data/dilemmas'
import type { PlayRecord } from '../types'

const dilemma = DILEMMAS[0]
const record: PlayRecord = {
  date: '2026-10-31',
  dilemmaId: dilemma.id,
  choice: 'A',
  result: 'majority',
  pointsEarned: 10,
  splitA: 62,
  splitB: 38,
}

describe('buildSpoilerFreeShareText', () => {
  const text = buildSpoilerFreeShareText(record, 3)

  it('contains date, points, and streak', () => {
    expect(text).toContain('2026-10-31')
    expect(text).toContain('+10 pts')
    expect(text).toContain('Candle streak: 3')
    expect(text).toContain('haunted-verdict.vercel.app')
  })

  it('contains NO dilemma content', () => {
    expect(text).not.toContain(dilemma.question)
    expect(text).not.toContain(dilemma.optionA)
    expect(text).not.toContain(dilemma.optionB)
  })

  it('contains NO percentages and NO chosen side', () => {
    expect(text).not.toContain('62%')
    expect(text).not.toContain('38%')
    expect(text).not.toMatch(/picked|chose/i)
  })

  it('renders the minority line without points inflation', () => {
    const sad: PlayRecord = { ...record, result: 'minority', pointsEarned: 0 }
    const t = buildSpoilerFreeShareText(sad, 0)
    expect(t).toContain('💀')
    expect(t).toContain('+0 pts')
    expect(t).toContain('Candle streak: 0')
  })
})
