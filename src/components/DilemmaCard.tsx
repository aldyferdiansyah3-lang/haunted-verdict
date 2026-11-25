import type { Dilemma } from '../types'
import { Verdi } from './Verdi'

interface Props {
  dilemma: Dilemma
  onVote: (choice: 'A' | 'B') => void
}

export function DilemmaCard({ dilemma, onVote }: Props) {
  return (
    <div className="bg-crypt-purple rounded-2xl p-6 md:p-8 shadow-lg w-full max-w-xl mx-auto">
      {/* Verdi: hopeful before voting (Req 10.2) */}
      <div className="flex justify-center mb-4">
        <Verdi mood="hopeful" size={72} />
      </div>

      {/* Dilemma question: display font, 28px+ on desktop (steering) */}
      <p className="font-display text-ghost-white text-center text-xl md:text-3xl leading-snug mb-8">
        {dilemma.question}
      </p>

      <div className="flex flex-col gap-4">
        <VoteButton label={dilemma.optionA} letter="A" onClick={() => onVote('A')} />
        <VoteButton label={dilemma.optionB} letter="B" onClick={() => onVote('B')} />
      </div>
    </div>
  )
}

function VoteButton({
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
        rounded-xl px-5 py-4 font-sans text-ghost-white text-base md:text-lg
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
