import { useEffect, useState, useCallback } from 'react'
import type { Dilemma, PlayRecord } from '../types'
import type { VerdictState } from '../lib/game'
import { shareResult, shareSpoilerFree } from '../lib/share'
import { Verdi, type VerdiMood } from './Verdi'

interface Props {
  dilemma: Dilemma
  verdict: VerdictState | null
  record: PlayRecord | null
  countdown: string
  streak?: number
}

export function ResultPanel({ dilemma, verdict, record, countdown, streak = 0 }: Props) {
  // Either a fresh verdict (in-memory) or a persisted record (after refresh)
  const splitA = verdict?.splitA ?? record?.splitA ?? 50
  const splitB = verdict?.splitB ?? record?.splitB ?? 50
  const result = verdict?.result ?? record?.result
  const choice = verdict?.record.choice ?? record?.choice

  // Animate bar widths from 0 on mount (Req 10.3)
  const [grown, setGrown] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setGrown(true), 50)
    return () => clearTimeout(t)
  }, [])

  const headline =
    result === 'majority'
      ? 'You called the majority! +10'
      : result === 'tie'
        ? 'The spirits are split. +5'
        : 'The crowd went the other way. +0'

  // Verdi's expression mirrors the outcome (Req 10.2)
  const verdiMood: VerdiMood =
    result === 'majority' ? 'cheering' : result === 'tie' ? 'tie' : 'consoling'

  // Verdict colour: ectoplasm for majority, blood moon for minority (steering)
  const headlineColor =
    result === 'majority'
      ? 'text-ectoplasm'
      : result === 'tie'
        ? 'text-candlelight'
        : 'text-blood-moon'

  // Share button state (Req 9.1)
  const [shareLabel, setShareLabel] = useState('Share result')
  const activeRecord = verdict?.record ?? record
  const handleShare = useCallback(async () => {
    if (!activeRecord) return
    const outcome = await shareResult(dilemma, activeRecord)
    if (outcome === 'shared') setShareLabel('Shared! 👻')
    else if (outcome === 'copied') setShareLabel('Copied to clipboard! 📋')
    else setShareLabel('Could not share')
    setTimeout(() => setShareLabel('Share result'), 3000)
  }, [dilemma, activeRecord])

  // Spoiler-free share (Req 12.4): no dilemma, no choice, no percentages.
  const [spoilerLabel, setSpoilerLabel] = useState('Share spoiler-free 🕯️')
  const handleSpoilerFreeShare = useCallback(async () => {
    if (!activeRecord) return
    const outcome = await shareSpoilerFree(activeRecord, streak)
    if (outcome === 'shared') setSpoilerLabel('Shared! 👻')
    else if (outcome === 'copied') setSpoilerLabel('Copied — no spoilers! 📋')
    else setSpoilerLabel('Could not share')
    setTimeout(() => setSpoilerLabel('Share spoiler-free 🕯️'), 3000)
  }, [activeRecord, streak])

  return (
    <div className="bg-crypt-purple rounded-2xl p-6 md:p-8 shadow-lg w-full max-w-xl mx-auto">
      {/* Verdi reacts to the verdict (Req 10.2) */}
      <div className="flex justify-center mb-3">
        <Verdi mood={verdiMood} size={80} />
      </div>

      <p className="font-display text-candlelight text-center text-xl md:text-2xl mb-2">
        {dilemma.question}
      </p>
      <p
        className={`text-center font-display text-lg md:text-xl mb-6 ${headlineColor}`}
        data-testid="headline"
      >
        {headline}
      </p>

      <SplitBar letter="A" label={dilemma.optionA} percent={splitA} grown={grown} isPlayer={choice === 'A'} />
      <div className="h-3" />
      <SplitBar letter="B" label={dilemma.optionB} percent={splitB} grown={grown} isPlayer={choice === 'B'} />

      {/* Share button (Req 9.1) */}
      <button
        onClick={handleShare}
        className="
          mt-6 w-full py-3 rounded-xl font-sans text-sm font-semibold
          bg-candlelight text-midnight hover:bg-candlelight/90
          transition-colors duration-150
          focus:outline-none focus:ring-2 focus:ring-candlelight focus:ring-offset-2 focus:ring-offset-crypt-purple
        "
      >
        {shareLabel}
      </button>

      {/* Spoiler-free share (Req 12.4) — safe to post before friends play */}
      <button
        onClick={handleSpoilerFreeShare}
        className="
          mt-3 w-full py-2.5 rounded-xl font-sans text-sm
          bg-midnight text-fog-grey border border-fog-grey/30
          hover:text-ghost-white hover:border-candlelight/60
          transition-colors duration-150
          focus:outline-none focus:ring-2 focus:ring-candlelight
        "
      >
        {spoilerLabel}
      </button>

      <p className="text-center text-fog-grey text-sm mt-4">
        Next dilemma in {countdown}
      </p>
    </div>
  )
}

function SplitBar({
  letter, label, percent, grown, isPlayer,
}: {
  letter: string
  label: string
  percent: number
  grown: boolean
  isPlayer: boolean
}) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className={isPlayer ? 'text-candlelight font-semibold' : 'text-ghost-white'}>
          {letter}. {label} {isPlayer ? '· your call' : ''}
        </span>
        <span className="text-fog-grey">{percent}%</span>
      </div>
      <div className="h-6 bg-midnight rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-out ${isPlayer ? 'bg-candlelight' : 'bg-fog-grey/60'}`}
          style={{ width: grown ? `${percent}%` : '0%' }}
        />
      </div>
    </div>
  )
}
