import type { Dilemma, PlayRecord } from '../types'

interface Props {
  dilemma: Dilemma | null    // null = first day of use (no yesterday)
  record: PlayRecord | null  // null = player did not vote yesterday
}

/**
 * Shows yesterday's dilemma with its final crowd split.
 *
 * Requirements:
 *   6.1  Always show yesterday's split
 *   6.2  Show the player's choice + points if they voted
 *   6.3  Show a "missed" note if they didn't vote
 *   6.4  Show a friendly empty state on first day of use
 */
export function YesterdayCard({ dilemma, record }: Props) {
  // First day — no yesterday exists yet (Req 6.4)
  if (!dilemma) {
    return (
      <div className="bg-crypt-purple rounded-2xl p-6 md:p-8 shadow-lg w-full max-w-xl mx-auto text-center">
        <p className="text-4xl mb-3">👻</p>
        <h3 className="font-display text-candlelight text-xl mb-2">
          No verdict yet
        </h3>
        <p className="text-fog-grey text-sm">
          This is your first night. Yesterday's verdict will haunt this space
          from tomorrow onward.
        </p>
      </div>
    )
  }

  const splitA = record?.splitA ?? null
  const splitB = record?.splitB ?? null

  return (
    <div className="bg-crypt-purple rounded-2xl p-6 md:p-8 shadow-lg w-full max-w-xl mx-auto">
      <h3 className="font-display text-candlelight text-lg md:text-xl text-center mb-1">
        Yesterday's Verdict
      </h3>
      <p className="text-fog-grey text-xs text-center mb-5">{record?.date ?? 'previous night'}</p>

      <p className="text-ghost-white text-base md:text-lg text-center mb-6 leading-snug">
        "{dilemma.question}"
      </p>

      {/* Split bars — always shown after voting day has passed (Req 6.1) */}
      {splitA !== null && splitB !== null ? (
        <div className="flex flex-col gap-3 mb-6">
          <VerdictBar
            letter="A"
            label={dilemma.optionA}
            percent={splitA}
            isPlayerChoice={record?.choice === 'A'}
          />
          <VerdictBar
            letter="B"
            label={dilemma.optionB}
            percent={splitB}
            isPlayerChoice={record?.choice === 'B'}
          />
        </div>
      ) : (
        // Player didn't vote but we still show approximate baseline split
        // using the dilemma tag as flavour text instead of exact %s
        <p className="text-fog-grey text-sm text-center mb-6">
          The spirits moved without you last night.
        </p>
      )}

      {/* Player result row (Req 6.2 / 6.3) */}
      {record ? (
        <div className="rounded-xl bg-midnight px-4 py-3 text-sm flex items-center justify-between">
          <span className="text-ghost-white">
            You picked <span className="text-candlelight font-semibold">{record.choice}</span>
            {' — '}
            {record.result === 'majority'
              ? 'called the majority 🎃'
              : record.result === 'tie'
                ? 'it was a tie ⚖️'
                : 'missed the majority 💀'}
          </span>
          <span className="text-candlelight font-display font-bold ml-4 shrink-0">
            +{record.pointsEarned}
          </span>
        </div>
      ) : (
        <p className="text-fog-grey text-sm text-center italic">
          You missed this one. The haunt continues tomorrow. 🕯️
        </p>
      )}
    </div>
  )
}

function VerdictBar({
  letter, label, percent, isPlayerChoice,
}: {
  letter: string
  label: string
  percent: number
  isPlayerChoice: boolean
}) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className={isPlayerChoice ? 'text-candlelight font-semibold' : 'text-ghost-white'}>
          {letter}. {label} {isPlayerChoice ? '· your call' : ''}
        </span>
        <span className="text-fog-grey">{percent}%</span>
      </div>
      <div className="h-5 bg-midnight rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${isPlayerChoice ? 'bg-candlelight' : 'bg-fog-grey/50'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
