import type { PlayerState } from '../types'
import { buildLeaderboard } from '../lib/rivals'

interface Props {
  state: PlayerState
}

/**
 * Top-5 leaderboard plus a pinned player row when outside the top 5.
 * Shows NO information about today's dilemma split (Req 5.4).
 */
export function Leaderboard({ state }: Props) {
  const { topFive, playerRow } = buildLeaderboard(state.totalPoints)

  return (
    <section className="w-full max-w-xl mx-auto">
      <h2 className="font-display text-candlelight text-xl md:text-2xl mb-4 text-center">
        Haunted Leaderboard
      </h2>

      <div className="bg-crypt-purple rounded-2xl p-4 md:p-6 shadow-lg">
        <ul className="flex flex-col gap-2">
          {topFive.map((row) => (
            <LeaderboardRow key={row.name} {...row} />
          ))}
        </ul>

        {playerRow && (
          <>
            <div className="flex items-center gap-2 my-3 px-2" aria-hidden>
              <span className="h-px flex-1 bg-fog-grey/20" />
              <span className="text-fog-grey text-xs uppercase tracking-widest">
                your spot
              </span>
              <span className="h-px flex-1 bg-fog-grey/20" />
            </div>
            <ul>
              <LeaderboardRow {...playerRow} pinned />
            </ul>
          </>
        )}
      </div>
    </section>
  )
}

function LeaderboardRow({
  rank, name, emoji, score, isPlayer, pinned,
}: {
  rank: number
  name: string
  emoji: string
  score: number
  isPlayer: boolean
  pinned?: boolean
}) {
  return (
    <li
      className={`
        flex items-center gap-3 rounded-xl px-4 py-3
        ${isPlayer
          ? 'bg-midnight border border-candlelight/60'
          : 'bg-midnight/60 border border-transparent'}
        ${pinned ? 'opacity-90' : ''}
      `}
    >
      <span
        className={`
          font-display text-lg w-7 text-center shrink-0
          ${rank === 1 ? 'text-candlelight' : 'text-fog-grey'}
        `}
      >
        {rank}
      </span>
      <span className="text-xl shrink-0" aria-hidden>
        {emoji}
      </span>
      <span
        className={`
          flex-1 truncate
          ${isPlayer ? 'text-ghost-white font-semibold' : 'text-ghost-white'}
        `}
      >
        {name} {isPlayer && <span className="text-fog-grey text-sm">(you)</span>}
      </span>
      <span
        className={`
          font-sans font-bold shrink-0
          ${isPlayer ? 'text-candlelight' : 'text-ghost-white'}
        `}
      >
        {score}
      </span>
    </li>
  )
}
