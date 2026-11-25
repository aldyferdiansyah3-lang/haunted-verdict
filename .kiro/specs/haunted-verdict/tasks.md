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

- [ ] 11. Build, deploy, and submission polish
  - Production build passes; deploy the static site to Vercel; verify the
    live URL on desktop and mobile.
  - Finalize `README.md` (what it is, how to run locally, how Kiro was used).
  - _Requirements: 10.4_
