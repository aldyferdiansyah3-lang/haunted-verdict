# Design Document — Haunted Verdict

## Overview

Haunted Verdict is a client-only single-page web app (React + Vite + Tailwind
CSS, TypeScript). There is no server in v1: the daily dilemma is derived from
the UTC date, the crowd is a deterministic seeded model behind a
`CrowdProvider` interface, and all player state persists in localStorage. This
keeps the app free to host as static files and always playable by judges.

## Architecture

- `src/data/dilemmas.ts` — the Dilemma Bank (50 dilemmas, stable IDs hv-001…).
- `src/lib/date.ts` — UTC day helpers: current Game Day, days-since-epoch,
  dilemma index, yesterday, ms until next midnight UTC.
- `src/lib/crowd.ts` — `CrowdProvider` interface + `SeededCrowdProvider`:
  hashes a dilemma ID to a baseline split in the 35–65 band.
- `src/lib/rivals.ts` — Rival Spirit definitions and their deterministic
  score-for-date function.
- `src/lib/store.ts` — PlayerState load/save (single localStorage key
  `haunted-verdict-v1`), corruption-safe parsing, streak reconciliation on
  load.
- `src/lib/game.ts` — pure game logic: apply a vote (record, scoring, streak),
  compute verdict, build leaderboard rows. Pure functions, unit- and
  property-tested.
- `src/components/` — `App`, `Header` (points + candle streak), `DilemmaCard`
  (blind vote), `ResultPanel` (reveal + share), `Leaderboard`,
  `YesterdayCard`, `HowToPlay`, `Verdi` (mascot, 3 expressions).
- Styling follows `.kiro/steering/haunted-ui.md` at all times.

## Data Models

    interface Dilemma { id: string; question: string; optionA: string;
                        optionB: string; tag: string }
    interface CrowdSplit { votesA: number; votesB: number }
    interface PlayRecord { date: string; dilemmaId: string;
                        choice: 'A' | 'B';
                        result: 'majority' | 'tie' | 'minority';
                        pointsEarned: number; splitA: number; splitB: number }
    interface PlayerState { totalPoints: number; currentStreak: number;
                        bestStreak: number; lastPlayedDate: string | null;
                        history: Record<string, PlayRecord> }
    interface RivalSpirit { name: string; emoji: string; baseScore: number;
                        seed: string }

## Key Algorithms

- **Dilemma of the day:** `index = daysSinceEpoch(utcToday) % bank.length`.
- **Crowd baseline:** hash `dilemma.id` (e.g. FNV-1a) → map to a total vote
  count (900–2400) and an A-share in [0.35, 0.65]; votesB = total − votesA.
  Percentages shown after the player's vote are rounded so they sum to 100
  (largest-remainder).
- **Scoring:** merge player vote into baseline; majority +10, tie +5,
  minority +0; streak per Requirement 4; best streak updated.
- **Streak reconciliation on load:** if lastPlayedDate is not today or
  yesterday (UTC), currentStreak is treated as 0.
- **Rival score on date D:** baseScore + sum over each day from launch epoch
  to D of seeded daily gain in {0, 5, 10}; computed incrementally and cached.

## Correctness Properties

1. Same UTC date always selects the same dilemma; rotation cycles the full
   bank before repeating.
2. At most one PlayRecord exists per date.
3. pointsEarned ∈ {0, 5, 10}; totalPoints = Σ pointsEarned over history.
4. 0 ≤ currentStreak ≤ days played; bestStreak ≥ currentStreak.
5. Displayed percentages are integers in [0, 100] summing to exactly 100.
6. A dilemma ID's baseline is stable and each side stays within 35–65%.
7. Rival scores are non-decreasing over time and include no future days.

## Error Handling

- Missing/corrupt localStorage → fresh PlayerState, no crash (Requirement 7.3).
- Share falls back to clipboard when Web Share API is unavailable.
- All game logic is pure and synchronous; there are no network failure modes
  in v1.

## Testing Strategy

- Unit tests for date/rotation, baseline band, scoring, streak rules.
- Property-based tests (fast-check) for the seven Correctness Properties,
  run via the project's test script and the on-save agent hook.
