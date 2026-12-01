import type { PlayRecord } from '../types'
import { crowdProvider, toPercents } from './crowd'
import type { CrowdProvider } from './crowd'
import { utcToday, dilemmaIndexForDate } from './date'
import { DILEMMAS } from '../data/dilemmas'

export type VoteResult = 'majority' | 'tie' | 'minority'

export interface VerdictState {
  record: PlayRecord
  splitA: number
  splitB: number
  result: VoteResult
  pointsEarned: number
}

function getDilemmaIdForDate(dateStr: string): string {
  return DILEMMAS[dilemmaIndexForDate(dateStr)].id
}

export function applyVote(
  choice: 'A' | 'B',
  dateStr: string = utcToday(),
  provider: CrowdProvider = crowdProvider,
): VerdictState {
  const dilemmaId = getDilemmaIdForDate(dateStr)
  const split = provider.addVote(dilemmaId, choice)

  const [splitA, splitB] = toPercents(split.votesA, split.votesB)

  const playerVotes = choice === 'A' ? split.votesA : split.votesB
  const otherVotes  = choice === 'A' ? split.votesB : split.votesA

  let result: VoteResult
  let pointsEarned: number

  if (playerVotes > otherVotes) {
    result = 'majority'
    pointsEarned = 10
  } else if (playerVotes === otherVotes) {
    result = 'tie'
    pointsEarned = 5
  } else {
    result = 'minority'
    pointsEarned = 0
  }

  const record: PlayRecord = {
    date: dateStr,
    dilemmaId,
    choice,
    result,
    pointsEarned,
    splitA,
    splitB,
  }

  return { record, splitA, splitB, result, pointsEarned }
}

export function alreadyVotedToday(
  history: Record<string, PlayRecord>,
  dateStr: string = utcToday(),
): boolean {
  return history[dateStr] !== undefined
}

export function todayRecord(
  history: Record<string, PlayRecord>,
  dateStr: string = utcToday(),
): PlayRecord | null {
  return history[dateStr] ?? null
}
