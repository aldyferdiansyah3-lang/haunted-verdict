/**
 * Verdi — the Haunted Verdict mascot (Requirement 10.2)
 *
 * A small round ghost rendered as a simple SVG. Three expressions:
 *   hopeful  — pre-vote, leaning toward the dilemma
 *   cheering — majority call, arms up, sparkles
 *   consoling — minority call, gentle head-tilt, close to tears
 *   (tie renders the hopeful face with a balanced tilt)
 *
 * Gentle motion only: a slow float. No flashing.
 */

export type VerdiMood = 'hopeful' | 'cheering' | 'consoling' | 'tie'

export function Verdi({
  mood,
  size = 96,
  className,
}: {
  mood: VerdiMood
  size?: number
  className?: string
}) {
  return (
    <div
      className={`animate-verdi-float ${className ?? ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Verdi the ghost, ${mood}`}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%">
        {/* Body: round ghost with wavy bottom */}
        <path
          d="
            M50 12
            C 28 12, 14 30, 14 52
            C 14 66, 18 76, 24 84
            C 28 78, 32 84, 36 84
            C 40 84, 42 78, 46 84
            C 50 88, 54 78, 58 84
            C 62 88, 66 78, 70 84
            C 74 88, 78 78, 80 76
            C 85 68, 86 60, 86 52
            C 86 30, 72 12, 50 12
            Z
          "
          fill="#F4F1EA"
          stroke="#9A93AD"
          strokeWidth="1.5"
        />

        {/* Eyes and mouth vary by mood */}
        {mood === 'hopeful' && (
          <g>
            <circle cx="38" cy="44" r="5" fill="#14101F" />
            <circle cx="62" cy="44" r="5" fill="#14101F" />
            <circle cx="39.5" cy="42.5" r="1.5" fill="#F4F1EA" />
            <circle cx="63.5" cy="42.5" r="1.5" fill="#F4F1EA" />
            <ellipse cx="50" cy="60" rx="6" ry="4" fill="#14101F" />
          </g>
        )}

        {mood === 'cheering' && (
          <g>
            {/* happy squint eyes */}
            <path d="M33 44 q5 -6 10 0" stroke="#14101F" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M57 44 q5 -6 10 0" stroke="#14101F" strokeWidth="3" fill="none" strokeLinecap="round" />
            {/* big open smile */}
            <path d="M40 56 q10 12 20 0" fill="#14101F" />
            {/* blush */}
            <circle cx="30" cy="55" r="4" fill="#E5484D" opacity="0.25" />
            <circle cx="70" cy="55" r="4" fill="#E5484D" opacity="0.25" />
            {/* raised arms */}
            <path d="M14 46 q-8 -10 -4 -18" stroke="#F4F1EA" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M86 46 q8 -10 4 -18" stroke="#F4F1EA" strokeWidth="6" strokeLinecap="round" fill="none" />
            {/* sparkles */}
            <path d="M20 22 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 z" fill="#FFB347" />
            <path d="M80 20 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5 z" fill="#8FE388" />
          </g>
        )}

        {mood === 'consoling' && (
          <g>
            {/* sad droopy eyes with a tear */}
            <path d="M33 44 q5 4 10 0" stroke="#14101F" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M57 44 q5 4 10 0" stroke="#14101F" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M38 50 q-2 6 0 9 q2 -3 0 -9" fill="#9A93AD" opacity="0.6" />
            {/* small frown */}
            <path d="M44 62 q6 -5 12 0" stroke="#14101F" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        )}

        {mood === 'tie' && (
          <g>
            {/* balanced straight face, one raised brow */}
            <circle cx="38" cy="44" r="5" fill="#14101F" />
            <circle cx="62" cy="44" r="5" fill="#14101F" />
            <path d="M56 36 q6 -3 8 1" stroke="#14101F" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M46 60 q4 3 8 0" stroke="#14101F" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  )
}
