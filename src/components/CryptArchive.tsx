import { useMemo, useState } from 'react'
import type { Dilemma } from '../types'
import { DILEMMAS } from '../data/dilemmas'
import { todaysDilemma } from '../lib/date'
import { semanticPriorSplit } from '../lib/liveCrowd'
import { toPercents } from '../lib/crowd'
import { controversyWhisper } from '../lib/controversy'
import { Verdi } from './Verdi'

/**
 * Crypt Archive — Requirement 12.3
 *
 * Past dilemmas as tombstones. Opening one starts a PRACTICE round that
 * lives entirely in this component's React state: it reads the Semantic
 * Prior directly and never touches the store, PlayRecords, points, or the
 * Candle Streak. Today's dilemma is excluded — the daily round stays sacred.
 */
export function CryptArchive() {
  const today = todaysDilemma()
  const tombstones = useMemo(
    () => DILEMMAS.filter((d) => d.id !== today.id),
    [today.id],
  )
  const [open, setOpen] = useState<Dilemma | null>(null)

  if (open) {
    return <PracticeRound dilemma={open} onClose={() => setOpen(null)} />
  }

  return (
    <div className="w-full max-w-xl mx-auto">
      <p className="text-center text-fog-grey text-sm mb-5">
        The crypt keeps every dilemma but today&rsquo;s. Open a tombstone to
        practice reading the crowd — practice never touches your points or
        your candle streak.
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {tombstones.map((d) => (
          <button
            key={d.id}
            onClick={() => setOpen(d)}
            className="
              bg-crypt-purple border border-fog-grey/25 rounded-t-full rounded-b-xl
              px-3 pt-5 pb-4 text-center
              hover:border-candlelight/70 transition-colors duration-150
              focus:outline-none focus:ring-2 focus:ring-candlelight
            "
          >
            <div className="text-xl mb-1" aria-hidden>
              🪦
            </div>
            <div className="font-display text-candlelight text-xs tracking-wide mb-1">
              {d.tag}
            </div>
            <div className="text-ghost-white/85 text-xs leading-snug line-clamp-3">
              {d.question}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

function PracticeRound({
  dilemma,
  onClose,
}: {
  dilemma: Dilemma
  onClose: () => void
}) {
  const [pick, setPick] = useState<'A' | 'B' | null>(null)
  const split = semanticPriorSplit(dilemma)
  const [pctA, pctB] = toPercents(split.votesA, split.votesB)
  const playerPct = pick === 'A' ? pctA : pctB
  const otherPct = pick === 'A' ? pctB : pctA
  const outcome =
    pick === null
      ? null
      : playerPct > otherPct
        ? 'You read the crowd — majority call! (practice)'
        : playerPct === otherPct
          ? 'The spirits are split. (practice)'
          : 'The crowd went the other way. (practice)'

  return (
    <div className="bg-crypt-purple rounded-2xl p-6 md:p-8 shadow-lg w-full max-w-xl mx-auto">
      <div className="flex justify-center mb-2">
        <Verdi mood={pick === null ? 'hopeful' : playerPct >= otherPct ? 'cheering' : 'consoling'} size={64} />
      </div>
      <p className="text-center text-fog-grey italic text-sm mb-4">
        Verdi whispers: &ldquo;{controversyWhisper(split)}&rdquo;
      </p>
      <p className="font-display text-ghost-white text-center text-xl md:text-2xl leading-snug mb-6">
        {dilemma.question}
      </p>

      {pick === null ? (
        <div className="flex flex-col gap-4">
          <PracticeButton label={dilemma.optionA} letter="A" onClick={() => setPick('A')} />
          <PracticeButton label={dilemma.optionB} letter="B" onClick={() => setPick('B')} />
        </div>
      ) : (
        <div>
          <p className="text-center font-display text-candlelight text-lg mb-5">{outcome}</p>
          <PracticeBar letter="A" label={dilemma.optionA} percent={pctA} isPlayer={pick === 'A'} />
          <div className="h-3" />
          <PracticeBar letter="B" label={dilemma.optionB} percent={pctB} isPlayer={pick === 'B'} />
          <p className="text-center text-fog-grey text-xs mt-5">
            Practice round — the crowd here is the Semantic Prior, and nothing
            was recorded. Your streak is exactly as you left it.
          </p>
        </div>
      )}

      <button
        onClick={onClose}
        className="
          mt-6 w-full py-2.5 rounded-xl font-sans text-sm
          bg-midnight text-fog-grey border border-fog-grey/30
          hover:text-ghost-white hover:border-candlelight/60
          transition-colors duration-150
          focus:outline-none focus:ring-2 focus:ring-candlelight
        "
      >
        ← Back to the crypt
      </button>
    </div>
  )
}

function PracticeButton({
  label, letter, onClick,
}: {
  label: string
  letter: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="
        flex items-start gap-3 w-full text-left
        bg-midnight hover:bg-crypt-purple/80 border border-fog-grey/30
        hover:border-candlelight/70 transition-colors duration-200
        rounded-xl px-5 py-4 font-sans text-ghost-white text-base
        focus:outline-none focus:ring-2 focus:ring-candlelight
      "
    >
      <span className="shrink-0 font-display text-candlelight text-lg leading-none mt-0.5">
        {letter}
      </span>
      <span className="leading-snug">{label}</span>
    </button>
  )
}

function PracticeBar({
  letter, label, percent, isPlayer,
}: {
  letter: string
  label: string
  percent: number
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
      <div className="h-5 bg-midnight rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${isPlayer ? 'bg-candlelight' : 'bg-fog-grey/60'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
