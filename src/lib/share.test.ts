import { describe, it, expect } from 'vitest'
import { buildShareText } from './share'
import type { Dilemma, PlayRecord } from '../types'

const dilemma: Dilemma = {
  id: 'hv-001',
  tag: 'ghosts',
  question: 'You hear a knock at midnight. Who do you hope it is?',
  optionA: 'A polite vampire who always knocks first',
  optionB: 'A ghost who forgot how doors work',
}

const baseRecord: PlayRecord = {
  date: '2026-10-31',
  dilemmaId: 'hv-001',
  choice: 'A',
  result: 'majority',
  pointsEarned: 10,
  splitA: 55,
  splitB: 45,
}

describe('buildShareText (Req 9.1)', () => {
  it('includes the dilemma question', () => {
    expect(buildShareText(dilemma, baseRecord)).toContain(dilemma.question)
  })

  it('includes the date', () => {
    expect(buildShareText(dilemma, baseRecord)).toContain('2026-10-31')
  })

  it('includes the player choice letter and option text', () => {
    const text = buildShareText(dilemma, baseRecord)
    expect(text).toContain('A')
    expect(text).toContain(dilemma.optionA)
  })

  it('includes the split percentages', () => {
    const text = buildShareText(dilemma, baseRecord)
    expect(text).toContain('55%')
    expect(text).toContain('45%')
  })

  it('includes the points earned', () => {
    expect(buildShareText(dilemma, baseRecord)).toContain('+10')
  })

  it('reports a tie result correctly', () => {
    const record: PlayRecord = { ...baseRecord, result: 'tie', pointsEarned: 5 }
    const text = buildShareText(dilemma, record)
    expect(text).toContain('+5')
    expect(text).toContain('split')
  })

  it('reports a minority result correctly', () => {
    const record: PlayRecord = { ...baseRecord, result: 'minority', pointsEarned: 0, choice: 'B' }
    const text = buildShareText(dilemma, record)
    expect(text).toContain('+0')
    expect(text).toContain(dilemma.optionB)
  })

  it('includes a URL', () => {
    expect(buildShareText(dilemma, baseRecord)).toMatch(/https?:\/\//)
  })
})
