/**
 * Share utility — Requirement 9.1
 *
 * Builds the share text and attempts Web Share API; falls back to clipboard.
 * Pure text building is separated from the async share action so it can be
 * unit-tested without a browser environment.
 */

import type { PlayRecord } from '../types'
import type { Dilemma } from '../types'

// ---------------------------------------------------------------------------
// Share text builder
// ---------------------------------------------------------------------------

/**
 * Builds the share text for a completed vote.
 *
 * Example output:
 *   🕯️ Haunted Verdict — 2026-10-31
 *   "You hear a knock at midnight. Who do you hope it is?"
 *   I picked A · 55% vs 45% · +10 pts 👻
 *   Play at: https://haunted-verdict.vercel.app
 */
export function buildShareText(dilemma: Dilemma, record: PlayRecord): string {
  const choiceLabel = record.choice === 'A' ? dilemma.optionA : dilemma.optionB
  const resultEmoji =
    record.result === 'majority' ? '🎃' : record.result === 'tie' ? '⚖️' : '💀'
  const pointsLabel =
    record.pointsEarned === 10
      ? '+10 pts — called the majority!'
      : record.pointsEarned === 5
        ? '+5 pts — the spirits were split!'
        : '+0 pts — missed the majority'

  return [
    `🕯️ Haunted Verdict — ${record.date}`,
    `"${dilemma.question}"`,
    `${resultEmoji} I picked ${record.choice}: "${choiceLabel}"`,
    `${record.splitA}% vs ${record.splitB}% · ${pointsLabel}`,
    `Play at: https://haunted-verdict.vercel.app`,
  ].join('\n')
}

// ---------------------------------------------------------------------------
// Spoiler-free share (Requirement 12.4) — Wordle-style
// ---------------------------------------------------------------------------

/**
 * Builds a spoiler-free share text: date, result, points, streak — and
 * NOTHING about the dilemma. No question, no chosen option, no percentages,
 * so friends who have not played today learn nothing about the crowd.
 *
 * Example output:
 *   🕯️ Haunted Verdict — 2026-10-31
 *   🎃 I read the crowd! +10 pts
 *   🔥 Candle streak: 3
 *   Play at: https://haunted-verdict.vercel.app
 */
export function buildSpoilerFreeShareText(record: PlayRecord, streak: number): string {
  const resultLine =
    record.result === 'majority'
      ? '🎃 I read the crowd!'
      : record.result === 'tie'
        ? '⚖️ The spirits were split!'
        : '💀 The crowd fooled me…'
  const pointsLabel =
    record.pointsEarned > 0 ? ` +${record.pointsEarned} pts` : ' +0 pts'

  return [
    `🕯️ Haunted Verdict — ${record.date}`,
    `${resultLine}${pointsLabel}`,
    `🔥 Candle streak: ${streak}`,
    `Play at: https://haunted-verdict.vercel.app`,
  ].join('\n')
}

/**
 * Shares the spoiler-free text (Web Share API where available, clipboard
 * fallback). Returns which path was taken.
 */
export async function shareSpoilerFree(
  record: PlayRecord,
  streak: number,
): Promise<ShareResult> {
  const text = buildSpoilerFreeShareText(record, streak)

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title: 'Haunted Verdict', text })
      return 'shared'
    } catch {
      // fall through to clipboard
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return 'copied'
    } catch {
      return 'error'
    }
  }

  return 'error'
}

// ---------------------------------------------------------------------------
// Share action (async, browser-only)
// ---------------------------------------------------------------------------

export type ShareResult = 'shared' | 'copied' | 'error'

/**
 * Attempts to share via the Web Share API; falls back to clipboard copy.
 * Returns a ShareResult indicating which path was taken.
 */
export async function shareResult(
  dilemma: Dilemma,
  record: PlayRecord,
): Promise<ShareResult> {
  const text = buildShareText(dilemma, record)

  // Web Share API (mobile / supported browsers)
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title: 'Haunted Verdict', text })
      return 'shared'
    } catch {
      // User cancelled or API unavailable — fall through to clipboard
    }
  }

  // Clipboard fallback
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return 'copied'
    } catch {
      return 'error'
    }
  }

  return 'error'
}
