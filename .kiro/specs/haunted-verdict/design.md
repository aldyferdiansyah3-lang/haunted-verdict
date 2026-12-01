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

## Polish Architecture (Dec 2026 — Requirements 11 & 12)

The v1 core stays exactly as designed above: pure, synchronous, zero-auth,
locked by the seven Correctness Properties. The polish is layered AROUND the
`CrowdProvider` boundary — the seam Requirement 8.3 reserved for a backend:

- `src/data/priors.ts` — the Semantic Prior table: one content-derived
  majority estimate per dilemma (percent for option A, 35–65), each with a
  one-line rationale. Authored by reading the dilemma text, never by hashing
  the ID. This replaces the ID-hash as the player-facing baseline.
- `src/lib/liveCrowd.ts` —
  - `SemanticPriorProvider`: a pure local `CrowdProvider` backed by the
    prior table (the offline fallback).
  - `mergeWithPrior(prior, real)`: Bayesian smoothing — the prior counts as
    `PRIOR_WEIGHT` (10) pseudo-votes (lowered from 50 in the 1 Dec audit
    fix, after server-side dedup landed); real votes add on top, so the split
    shifts monotonically as real votes accumulate.
  - `LiveCrowdProvider`: a `CrowdProvider` whose split is the merged
    (prior + real aggregate) once the player's own vote has been committed
    and the returned aggregate lands in its cache; before that — or after
    any fetch failure — it serves the pure prior. There is deliberately
    NO pre-commit read path: nothing fetches a tally before a vote exists.
    `addVote` never mutates the cache; it returns prior/merged + the
    player's vote.
  - `postVoteAndAggregate`: the only network surface — the vote POST,
    strict ~2 s timeout, try/catch; all failures degrade to the prior.
- `api/votes.js` — a thin Vercel serverless function (zero npm deps):
  `GET /api/votes?id=hv-001` returns the real aggregate; `POST` records one
  anonymous vote. It validates the dilemma ID against the bank and the
  choice against {A, B}, rate-limits per IP (best effort), dedups one
  vote per (IP, dilemma) per 24 h (atomic `SET NX EX` on Redis; the IP is
  SHA-256 hashed into the key), and stores counts
  in Upstash Redis via its REST API when `KV_REST_API_URL` /
  `KV_REST_API_TOKEN` (or the `UPSTASH_*` pair) are configured; otherwise it
  keeps an ephemeral in-memory tally so the endpoint still answers honestly
  on a warm instance. Every aggregate response names the active store
  (`store: "redis" | "memory"`). No secrets live in the repo — env only.
- `src/lib/game.ts` — `applyVote(choice, date, provider?)`: the optional
  provider parameter defaults to the existing seeded singleton, so every
  existing caller and property test behaves identically; the app injects
  `LiveCrowdProvider` at the boundary (the vote handler commits the vote
  first — bounded by the 2 s timeout — then passes the provider
  explicitly; nothing is fetched at mount).
- Costume-as-function (Requirement 12): `controversy.ts` maps the Semantic
  Prior's margin to a qualitative Verdi whisper (side never revealed —
  the live split is never consulted before the vote);
  `DilemmaCard` renders the candlelight shroud + wax-seal stamp;
  `CryptArchive` runs past dilemmas as in-memory practice against the prior
  provider (no store access); `share.ts` gains a spoiler-free builder;
  `ambience.ts` generates optional Web Audio atmosphere, off by default.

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
8. Live crowd aggregation: merging a Semantic Prior with any multiset of
   real votes yields integer percentages in [0, 100] summing to exactly
   100; adding a real vote for a side never decreases that side's count;
   with no real votes the merged split equals the prior; and the prior is a
   function of dilemma CONTENT (re-keying a dilemma's ID does not change
   its prior, while different content may carry a different prior).

## Error Handling

- Missing/corrupt localStorage → fresh PlayerState, no crash (Requirement 7.3).
- Share falls back to clipboard when Web Share API is unavailable.
- v1 game logic is pure and synchronous; there are no network failure modes
  in the core. The polish layer adds exactly one network surface (the votes
  endpoint) and every failure mode of it — timeout, HTTP error, malformed
  payload, offline — degrades to the local Semantic Prior with the game
  fully playable (Requirement 11.5).

## Testing Strategy

- Unit tests for date/rotation, baseline band, scoring, streak rules.
- Property-based tests (fast-check) for the seven Correctness Properties,
  run via the project's test script and the on-save agent hook.
- Polish: unit tests for prior/merge/fetch-fallback behaviour plus
  Property 8 (aggregation invariance + anti-hash content-keying) in the same
  fast-check suite — eight properties total.
