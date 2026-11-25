import type { PlayerState } from '../types'

interface Props {
  state: PlayerState
}

/**
 * Header bar: total points on the left, candle streak on the right.
 * The candle is lit (flame visible, flicker animation) when the streak
 * is greater than 0; unlit (grey flame outline) when 0 (Req 4.6).
 */
export function Header({ state }: Props) {
  return (
    <header className="w-full max-w-xl mx-auto flex items-center justify-between px-1 py-4">
      <div className="flex items-center gap-2">
        <span className="text-fog-grey text-xs uppercase tracking-widest">
          Points
        </span>
        <span
          data-testid="total-points"
          className="font-display text-ghost-white text-2xl font-bold"
        >
          {state.totalPoints}
        </span>
      </div>
      <Candle streak={state.currentStreak} />
    </header>
  )
}

/**
 * The candle motif. Lit when streak > 0, unlit when 0.
 * Gentle flicker animation on the flame (no flashing, per steering).
 */
function Candle({ streak }: { streak: number }) {
  const lit = streak > 0
  return (
    <div className="flex items-center gap-2" title={`Candle streak: ${streak}`}>
      <span
        data-testid="candle-streak"
        className="font-display text-ghost-white text-2xl font-bold"
      >
        {streak}
      </span>
      {/* Candle body + flame */}
      <svg
        width="24"
        height="36"
        viewBox="0 0 24 36"
        className="shrink-0"
        aria-label={lit ? 'Candle streak lit' : 'Candle unlit, streak is 0'}
      >
        {/* flame (only when lit) */}
        {lit && (
          <ellipse
            cx="12"
            cy="7"
            rx="4"
            ry="6"
            fill="#FFB347"
            className="animate-flicker"
            style={{ transformOrigin: '12px 12px' }}
          />
        )}
        {/* wick */}
        <line
          x1="12"
          y1="10"
          x2="12"
          y2="14"
          stroke={lit ? '#FFB347' : '#9A93AD'}
          strokeWidth="2"
        />
        {/* candle body */}
        <rect
          x="8"
          y="14"
          width="8"
          height="20"
          rx="2"
          fill={lit ? '#F4F1EA' : '#3d3550'}
        />
        {/* drip wax detail */}
        <path
          d="M8 14 q2 4 0 8 q-2 -4 0 -8"
          fill={lit ? '#F4F1EA' : '#3d3550'}
          opacity="0.8"
        />
      </svg>
      <span className="text-fog-grey text-xs uppercase tracking-widest">
        Streak
      </span>
    </div>
  )
}

/**
 * Best-streak pill — displays the all-time best (Req 4.5).
 * Not required by the header spec, but useful and cheap.
 */
export function BestStreakPill({ best }: { best: number }) {
  return (
    <span className="text-fog-grey text-xs border border-fog-grey/30 rounded-full px-3 py-1">
      Best: {best}
    </span>
  )
}

/**
 * Small internal hook — kept for future JS-driven flicker if needed.
 * Currently unused; flicker is handled via CSS animation.
 */
// function useFlicker(active: boolean) { ... }
