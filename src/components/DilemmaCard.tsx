import { useEffect, useRef, useState } from 'react'
import type { Dilemma } from '../types'
import { Verdi } from './Verdi'

interface Props {
  dilemma: Dilemma
  onVote: (choice: 'A' | 'B') => void
  /** Verdi's controversy tell — qualitative only, never a side or a number. */
  whisper: string
}

const SEAL_DELAY_MS = 550

export function DilemmaCard({ dilemma, onVote, whisper }: Props) {
  const [sealing, setSealing] = useState<'A' | 'B' | null>(null)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const handlePick = (choice: 'A' | 'B') => {
    if (sealing !== null) return
    setSealing(choice)
    // The wax seal stamps first; the verdict reveals once it lands (Req 12.2).
    timer.current = window.setTimeout(() => onVote(choice), SEAL_DELAY_MS)
  }

  return (
    <div className="bg-crypt-purple rounded-2xl p-6 md:p-8 shadow-lg w-full max-w-xl mx-auto">
      {/* Verdi: hopeful before voting (Req 10.2) */}
      <div className="flex justify-center mb-2">
        <Verdi mood="hopeful" size={72} />
      </div>

      {/* Verdi's controversy tell (Req 12.1): how divided the crowd is —
          never which side leads, never a number. */}
      <p className="text-center text-fog-grey italic text-sm mb-5 px-2">
        Verdi whispers: &ldquo;{whisper}&rdquo;
      </p>

      {/* Dilemma question: display font, 28px+ on desktop (steering) */}
      <p className="font-display text-ghost-white text-center text-xl md:text-3xl leading-snug mb-4">
        {dilemma.question}
      </p>

      {/* The call, stated plainly: you are guessing the majority. */}
      <p className="text-center text-ghost-white/85 text-sm mb-5">
        Call the crowd: which way did the haunted majority lean?
      </p>

      <div className="flex flex-col gap-4">
        <VoteButton
          label={dilemma.optionA}
          letter="A"
          sealing={sealing === 'A'}
          disabled={sealing !== null}
          onClick={() => handlePick('A')}
        />
        <VoteButton
          label={dilemma.optionB}
          letter="B"
          sealing={sealing === 'B'}
          disabled={sealing !== null}
          onClick={() => handlePick('B')}
        />
      </div>
    </div>
  )
}

function VoteButton({
  label, letter, sealing, disabled, onClick,
}: {
  label: string
  letter: string
  sealing: boolean
  disabled: boolean
  onClick: () => void
}) {
  // Candlelight shroud (Req 12.2): fog covers the option; the light follows
  // the player's pointer/focus and lifts the fog where it rests.
  // Touch-friendly (audit fix 5, 1 Dec): driven by POINTER events, not
  // mouse hover, so tap-and-drag on a touchscreen lifts the shroud too;
  // `touch-action: none` keeps the drag on the button instead of
  // scrolling the page mid-gesture.
  const [lightOn, setLightOn] = useState(false)
  const trackLight = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`)
    el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`)
    setLightOn(true)
  }
  const douseLight = () => setLightOn(false)

  return (
    <button
      onClick={onClick}
      onPointerMove={trackLight}
      onPointerDown={trackLight}
      onPointerUp={douseLight}
      onPointerLeave={douseLight}
      onPointerCancel={douseLight}
      disabled={disabled}
      style={{ touchAction: 'none' }}
      className="
        group relative overflow-hidden
        flex items-start gap-3 w-full text-left
        bg-midnight border border-fog-grey/30
        hover:border-candlelight/70 transition-colors duration-200
        rounded-xl px-5 py-4 font-sans text-ghost-white text-base md:text-lg
        focus:outline-none focus:ring-2 focus:ring-candlelight
        disabled:cursor-wait
      "
    >
      <span className="relative z-10 shrink-0 font-display text-candlelight text-lg leading-none mt-0.5">
        {letter}
      </span>
      <span className="relative z-10 leading-snug">{label}</span>

      {/* Fog layer — thins where the candlelight (pointer) rests */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 bg-midnight/50 group-hover:bg-midnight/20 group-focus:bg-midnight/20 transition-colors duration-300"
        style={{
          backgroundColor: lightOn ? 'rgba(20,16,31,0.2)' : undefined,
          backgroundImage:
            'radial-gradient(150px circle at var(--mx, 50%) var(--my, 50%), rgba(20,16,31,0) 0%, rgba(20,16,31,0.25) 60%, rgba(20,16,31,0.55) 100%)',
        }}
      />
      {/* Candle glow at the light's position */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          opacity: lightOn ? 1 : undefined,
          backgroundImage:
            'radial-gradient(120px circle at var(--mx, 50%) var(--my, 50%), rgba(255,179,71,0.22) 0%, rgba(255,179,71,0) 70%)',
        }}
      />

      {/* Wax seal stamp — lands on the chosen option before the reveal */}
      {sealing && (
        <span
          aria-hidden
          className="absolute inset-0 z-30 flex items-center justify-center"
        >
          <span className="animate-seal-stamp flex items-center justify-center w-14 h-14 rounded-full bg-blood-moon/90 border-2 border-candlelight/80 shadow-lg font-display text-ghost-white text-xl">
            {letter}
          </span>
        </span>
      )}
    </button>
  )
}
