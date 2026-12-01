import { useEffect, useState, useCallback } from 'react'
import { loadState, recordPlay } from './lib/store'
import {
  todaysDilemma,
  yesterdaysDilemma,
  utcToday,
  utcYesterday,
  msUntilNextMidnightUTC,
  formatCountdown,
} from './lib/date'
import { applyVote, todayRecord } from './lib/game'
import { liveCrowdProvider, postVote } from './lib/liveCrowd'
import { controversyWhisper } from './lib/controversy'
import { toggleAmbience } from './lib/ambience'
import type { VerdictState } from './lib/game'
import type { PlayerState } from './types'
import { DilemmaCard } from './components/DilemmaCard'
import { ResultPanel } from './components/ResultPanel'
import { Header, BestStreakPill } from './components/Header'
import { Leaderboard } from './components/Leaderboard'
import { YesterdayCard } from './components/YesterdayCard'
import { HowToPlay } from './components/HowToPlay'
import { CryptArchive } from './components/CryptArchive'
import { Atmosphere } from './components/Atmosphere'

type Tab = 'play' | 'leaderboard' | 'yesterday' | 'crypt' | 'how'

function App() {
  const [playerState, setPlayerState] = useState<PlayerState>(() => loadState())
  const [verdict, setVerdict] = useState<VerdictState | null>(null)
  const [countdown, setCountdown] = useState(() =>
    formatCountdown(msUntilNextMidnightUTC()),
  )
  const [tab, setTab] = useState<Tab>('play')
  // Bumped when the live crowd aggregate lands, so boundary-layer UI
  // (e.g. Verdi's controversy tell) re-renders with the freshest split.
  const [, setLiveTick] = useState(0)
  // Optional generated ambience (Req 12.5) — silent unless toggled on.
  const [ambienceOn, setAmbienceOn] = useState(false)
  const handleAmbienceToggle = useCallback(() => {
    setAmbienceOn(toggleAmbience())
  }, [])

  // Live countdown to next midnight UTC (Req 1.4)
  useEffect(() => {
    const id = setInterval(() => {
      setCountdown(formatCountdown(msUntilNextMidnightUTC()))
    }, 1000)
    return () => clearInterval(id)
  }, [])

  const dilemma = todaysDilemma()

  // Prefetch today's real crowd aggregate at the app boundary (Req 11).
  // Failure is silent: the provider keeps serving the Semantic Prior.
  useEffect(() => {
    let alive = true
    void liveCrowdProvider.prefetch(dilemma.id).then(() => {
      if (alive) setLiveTick((t) => t + 1)
    })
    return () => {
      alive = false
    }
  }, [dilemma.id])

  const handleVote = useCallback(
    (choice: 'A' | 'B') => {
      const v = applyVote(choice, utcToday(), liveCrowdProvider)
      const next = recordPlay(v.record)
      setVerdict(v)
      setPlayerState(next)
      // Fire-and-forget: the real aggregate learns from this vote, but the
      // local verdict never waits on the network (Req 11.6).
      postVote(dilemma.id, choice)
    },
    [dilemma.id],
  )
  const todayRec = todayRecord(playerState.history)
  const hasVoted = verdict !== null || todayRec !== null

  // Yesterday data (Req 6.1–6.4)
  // utcYesterday() is only valid after the first game day; before that the
  // dilemma bank still has an entry but we treat it as "first day" in the UI
  // by checking whether lastPlayedDate has ever been set.
  const isFirstDay = playerState.lastPlayedDate === null
  const yesterdayDilemma = isFirstDay ? null : yesterdaysDilemma()
  const yesterdayRec = isFirstDay
    ? null
    : (playerState.history[utcYesterday()] ?? null)

  return (
    <div className="min-h-screen bg-midnight text-ghost-white flex flex-col items-center px-4 pb-10 relative overflow-x-hidden">
      {/* Atmospheric fog + embers (Req 10.3, steering) */}
      <Atmosphere />
      {/* Header: points + candle streak */}
      <div className="w-full max-w-xl relative z-10">
        <Header state={playerState} />
        <div className="flex justify-end pr-1 -mt-2 mb-4">
          <BestStreakPill best={playerState.bestStreak} />
        </div>
      </div>

      {/* Title */}
      <h1 className="font-display text-candlelight text-3xl md:text-4xl mb-1 text-center">
        Haunted Verdict
      </h1>
      <p className="text-fog-grey text-sm mb-6">{utcToday()}</p>

      {/* Tab nav */}
      <nav className="flex flex-wrap gap-2 justify-center mb-8">
        <TabButton active={tab === 'play'} onClick={() => setTab('play')}>
          🕯️ Today
        </TabButton>
        <TabButton active={tab === 'yesterday'} onClick={() => setTab('yesterday')}>
          🌙 Yesterday
        </TabButton>
        <TabButton active={tab === 'leaderboard'} onClick={() => setTab('leaderboard')}>
          💀 Leaderboard
        </TabButton>
        <TabButton active={tab === 'crypt'} onClick={() => setTab('crypt')}>
          🪦 Crypt Archive
        </TabButton>
        <TabButton active={tab === 'how'} onClick={() => setTab('how')}>
          ❓ How to Play
        </TabButton>
        <TabButton active={ambienceOn} onClick={handleAmbienceToggle}>
          {ambienceOn ? '🔊 Ambience on' : '🔇 Ambience'}
        </TabButton>
      </nav>

      {/* Main content */}
      {tab === 'play' ? (
        hasVoted ? (
          <ResultPanel
            dilemma={dilemma}
            verdict={verdict}
            record={todayRec}
            countdown={countdown}
            streak={playerState.currentStreak}
          />
        ) : (
          <DilemmaCard
            dilemma={dilemma}
            onVote={handleVote}
            whisper={controversyWhisper(liveCrowdProvider.getSplit(dilemma.id))}
          />
        )
      ) : tab === 'yesterday' ? (
        <YesterdayCard dilemma={yesterdayDilemma} record={yesterdayRec} />
      ) : tab === 'leaderboard' ? (
        <Leaderboard state={playerState} />
      ) : tab === 'crypt' ? (
        <CryptArchive />
      ) : (
        <HowToPlay />
      )}

      <p className="text-fog-grey text-xs mt-8 text-center">
        One vote per day · New dilemma at midnight UTC
      </p>
    </div>
  )
}

function TabButton({
  active, onClick, children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`
        px-5 py-2 rounded-full text-sm font-sans transition-colors duration-150
        focus:outline-none focus:ring-2 focus:ring-candlelight
        ${active
          ? 'bg-candlelight text-midnight font-semibold'
          : 'bg-crypt-purple text-fog-grey hover:text-ghost-white border border-fog-grey/30'}
      `}
    >
      {children}
    </button>
  )
}

export default App
