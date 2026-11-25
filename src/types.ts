// Core data models for Haunted Verdict (see design.md)

export interface Dilemma {
  id: string
  question: string
  optionA: string
  optionB: string
  tag: string
}

export interface CrowdSplit {
  votesA: number
  votesB: number
}

export interface PlayRecord {
  date: string
  dilemmaId: string
  choice: 'A' | 'B'
  result: 'majority' | 'tie' | 'minority'
  pointsEarned: number
  splitA: number
  splitB: number
}

export interface PlayerState {
  totalPoints: number
  currentStreak: number
  bestStreak: number
  lastPlayedDate: string | null
  history: Record<string, PlayRecord>
}

export interface RivalSpirit {
  name: string
  emoji: string
  baseScore: number
  seed: string
}
