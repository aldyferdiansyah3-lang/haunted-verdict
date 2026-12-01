# Implementation Plan — Haunted Verdict

- [x] 1. Scaffold the project
  - Create a Vite + React + TypeScript app in this folder; add Tailwind CSS.
  - Add an MIT `LICENSE` file and a starter `README.md`.
  - Ensure `.gitignore` ignores `node_modules` and `dist` but NEVER `.kiro`.
  - _Requirements: 10.4_

- [x] 2. Data layer
  - Define the TypeScript types from the design doc.
  - Create the Dilemma Bank data file with 50 dilemmas (IDs hv-001…hv-050).
  - Implement the localStorage store: load, save, corruption-safe defaults.
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 3. Date and rotation logic
  - UTC day helpers, dilemma-of-the-day, yesterday, countdown to midnight UTC.
  - Unit tests for rotation determinism.
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 4. Crowd baseline provider
  - `CrowdProvider` interface + seeded provider (hash of dilemma ID, 35–65
    band, stable per ID).
  - Unit tests for stability and band.
  - _Requirements: 8.1, 8.2, 8.3_

- [x] 5. Voting flow and verdict
  - Dilemma card with blind A/B vote (no percentages before voting).
  - Apply-vote game logic: record, scoring (+10/+5/+0), result state with
    animated split bars summing to 100.
  - One-vote-per-day enforced in the data layer; refresh keeps result state.
  - _Requirements: 2.1–2.4, 3.1–3.6_

- [x] 6. Candle streak and header
  - Streak rules incl. tie-keeps, miss-resets, reconciliation on load; best
    streak tracking.
  - Header with points and candle/flame streak display (lit/unlit states).
  - _Requirements: 4.1–4.6_

- [x] 7. Leaderboard and rival spirits
  - Rival definitions + deterministic score-for-date; top-5 list; pinned
    player row with real rank when outside top 5.
  - _Requirements: 5.1–5.4_

- [x] 8. Yesterday's Verdict, How to Play, Share
  - Yesterday card incl. missed-day and first-day empty states.
  - How to Play view (3 steps, midnight UTC, browser storage note).
  - Share text via Web Share API with clipboard fallback.
  - _Requirements: 6.1–6.4, 9.1, 9.2_

- [x] 9. Haunted visual identity pass
  - Apply the `haunted-ui.md` steering guide to every screen: palette, fonts,
    tombstone cards, fog, candle flicker, Verdi mascot with 3 expressions.
  - Responsive check at mobile width.
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [x] 10. Property-based tests
  - fast-check properties for all seven Correctness Properties in the design
    doc; make the test script run unit + property tests.
  - _Requirements: 1.2, 2.2, 3.3, 3.5, 4.4, 5.3, 8.1_

- [x] 11. Build, deploy, and submission polish
  - Production build passes; deploy the static site to Vercel; verify the
    live URL on desktop and mobile.
  - Finalize `README.md` (what it is, how to run locally, how Kiro was used).
  - _Requirements: 10.4_

## Polish Plan (Dec 2026 — post-submission improvement window)

- [x] 12. Semantic Prior table
  - Content-derived majority estimate (percent A, 35–65) + one-line rationale
    for all 50 dilemmas, drafted by reading the dilemma text (dilemma-writer
    analysis pass) and stored as `src/data/priors.ts`. No ID hashing.
  - _Requirements: 11.1, 11.2_

- [x] 13. LiveCrowdProvider + votes endpoint
  - `src/lib/liveCrowd.ts`: SemanticPriorProvider, Bayesian merge
    (prior = 50 pseudo-votes), LiveCrowdProvider with prefetch cache,
    strict-timeout fetch, fire-and-forget post, total fallback to prior.
  - `api/votes.js`: thin serverless endpoint; bank/choice validation,
    best-effort rate limit, Upstash REST store when env is configured,
    in-memory tally otherwise. Zero-auth preserved.
  - `applyVote` gains an optional provider parameter (default unchanged);
    App prefetches today's split and injects the live provider.
  - _Requirements: 11.3–11.7_

- [x] 14. Property 8 + live-crowd unit tests
  - fast-check: aggregation invariance, monotonicity, prior fallback,
    content-keyed (anti-hash) priors. All seven original properties stay
    green, unmodified.
  - _Requirements: 11.4, 11.5_

- [x] 15. Costume as function
  - Verdi controversy tell (margin → qualitative whisper, side never
    revealed, no numbers pre-vote); candlelight shroud + wax-seal stamp on
    the vote card; Crypt Archive (in-memory practice, store untouched);
    spoiler-free Wordle-style share; optional Web Audio ambience toggle,
    silent by default.
  - _Requirements: 12.1–12.5, 2.1_

- [x] 16. MCP integration + audit
  - Playwright MCP configured in `.kiro/mcp.json` (no secrets) and used to
    audit the pre-vote DOM: no percentages, counts, or split hints may
    render before voting (Requirement 2.1). Findings logged in
    `.kiro/mcp-audit.md`. Six of six Kiro features now exercised.
  - _Requirements: 2.1_

