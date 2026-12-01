# 🕯️ Haunted Verdict

A daily haunted majority-guess web game. Every UTC day, every player sees the
same spooky dilemma with two choices (A and B). Vote once, **blind** — no
percentages are shown before you commit. After voting, the crowd split is
revealed:

- **+10 points** for calling the majority 🎃
- **+5 points** on an exact tie ⚖️
- **+0 points** for missing the majority 💀

Consecutive majority calls grow your **candle streak**. A top-5 leaderboard of
Rival Spirits keeps the competition haunted. Yesterday's verdict, a share
button, and a How to Play view round out the experience.

**The crowd is real.** Votes are anonymously aggregated by a thin serverless
endpoint and blended with a content-derived Semantic Prior (Bayesian
smoothing), so the split you are calling is made of actual players — and the
game still works fully offline on the prior alone. No account, ever: player
progress lives in browser `localStorage` and survives page refreshes.

**December polish — the costume became mechanics:** Verdi whispers a
*controversy tell* before you vote (how divided the crowd is — never which
side leads), the vote options sit under a candlelight shroud and take a
wax-seal stamp when chosen, the **Crypt Archive** offers in-memory practice
rounds on past dilemmas that never touch your score, and a spoiler-free
Wordle-style share card keeps today's dilemma secret. See
`.kiro/specs/haunted-verdict/` Requirements 11–12 and `.kiro/mcp-audit.md`.

## Play it live

**https://haunted-verdict.vercel.app**

Source: https://github.com/aldyferdiansyah3-lang/haunted-verdict

---

## Architecture

![Haunted Verdict architecture](docs/architecture.png)

One screen, one rule: **the first network call is the vote itself.** The
pre-vote page fetches nothing — Verdi's whisper is computed from the local
Semantic Prior — and the real aggregate arrives only as the response to
the player's own vote POST. The endpoint validates, rate-limits, and
dedups (one vote per IP per dilemma per day) before counting; the prior
enters the merge as just 10 pseudo-votes, so a handful of real players
can overturn it; and every response names its store
(`store: "redis" | "memory"`). Any failure degrades to the prior — the
game never dead-ends.

---

## Running locally

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (http://localhost:5173)
npm run dev

# 3. Run all tests (unit + property-based)
npm test

# 4. Production build (TypeScript check + Vite bundle → dist/)
npm run build

# 5. Preview the production build locally
npm run preview
```

Requires **Node 18+**.

---

## Project layout

```
api/
  votes.js            Thin serverless votes endpoint (validation, rate limit,
                      per-IP/per-dilemma dedup, store named in every response,
                      Upstash REST store via env, in-memory fallback)
  votes.test.js       Endpoint tests (store field, dedup semantics)
src/
  components/       React UI components
    App.tsx           Root with tab navigation
    Atmosphere.tsx    Fog gradient + ember particles
    CryptArchive.tsx  Past dilemmas as tombstones; in-memory practice rounds
    DilemmaCard.tsx   Blind A/B vote card (candlelight shroud + wax seal)
    Header.tsx        Points + candle-streak display
    HowToPlay.tsx     3-step rules view
    Leaderboard.tsx   Top-5 + pinned player row
    ResultPanel.tsx   Verdict reveal with animated split bars + share
    Verdi.tsx         Ghost mascot SVG (hopeful / cheering / consoling)
    YesterdayCard.tsx Yesterday's dilemma and split
  data/
    dilemmas.ts       50 dilemmas, IDs hv-001…hv-050
    priors.ts         Semantic Prior table — content-keyed majority estimates
  lib/
    ambience.ts       Optional Web Audio atmosphere (generated, off by default)
    controversy.ts    Verdi's controversy tell (margin-only, side-symmetric)
    crowd.ts          CrowdProvider interface + seeded baseline (test oracle)
    date.ts           UTC day helpers, rotation, countdown
    game.ts           Pure vote logic: scoring, verdict (provider-injectable)
    liveCrowd.ts      LiveCrowdProvider: prior + real votes, Bayesian merge,
                      strict-timeout fetch, total offline fallback
    properties.test.ts  fast-check property tests (8 correctness properties)
    rivals.ts         Rival Spirit definitions + deterministic score-for-date
    share.ts          Share builders (full + spoiler-free) + Web Share/clipboard
    store.ts          localStorage load/save with corruption-safe defaults
    streak.ts         Streak update + on-load reconciliation rules
  types.ts            Shared TypeScript interfaces
.kiro/
  specs/haunted-verdict/   requirements.md, design.md, tasks.md
  steering/haunted-ui.md   Visual identity guide (applied to every component)
                           + blind-vote integrity rules (no pre-vote tallies)
  hooks/                   prior-guard (Property 8 on bank/prior edits),
                           test-on-save (full suite on source edits)
  mcp.json                 Playwright MCP server configuration (no secrets)
  mcp-audit.md             DOM leak audit log (Requirement 2.1, 25/25 checks)
```

---

## How we used Kiro

Haunted Verdict was built entirely through Kiro's **spec-driven agentic
workflow**:

### 1. Specs as the single source of truth

Three documents in `.kiro/specs/haunted-verdict/` defined the whole project
before a line of code was written:

- **`requirements.md`** — ten user-story requirements with numbered acceptance
  criteria (the "what").
- **`design.md`** — architecture, data models, key algorithms, seven
  correctness properties, and a testing strategy (the "how").
- **`tasks.md`** — an 11-task implementation plan, each task referencing the
  requirements it satisfies, used as a checklist throughout the build.

Kiro worked through the task list one task at a time, reading the specs before
each implementation step and referencing requirement numbers in code comments.

### 2. Steering for visual consistency

The `.kiro/steering/haunted-ui.md` file defined the colour palette, typography
choices, motion rules, mascot brief, and voice guidelines. Because it is marked
`inclusion: always`, Kiro applied it automatically to every component — no
manual reminders needed. The result is a consistent haunted identity across all
eight screens with zero style drift between tasks.

### 3. Task-by-task verification

Each task ended with `npm run build` and `npm test` to confirm nothing broke.
Kiro marked tasks done in `tasks.md` only after a clean build and green tests,
giving a living audit trail of what was completed and when.

### 4. Test-first logic

Pure functions (`game.ts`, `streak.ts`, `crowd.ts`, `rivals.ts`) were written
alongside their unit tests. Property-based tests (Task 10, using
[fast-check](https://fast-check.dev/)) verified all seven correctness
properties from `design.md` against arbitrary inputs — covering rotation
determinism, scoring invariants, streak bounds, percentage arithmetic, baseline
stability, and rival-score monotonicity.

### 5. The December polish — spec-first again, plus MCP

The post-submission polish (tasks 12–16 in `tasks.md`) was run the same way:
Requirements 11–12 and an eighth correctness property were written into the
spec first, then implemented. A custom-agent analysis pass produced the
Semantic Prior table from the dilemmas' text. **Playwright MCP**
(`.kiro/mcp.json`) audited the rendered DOM against the blind-vote
requirement — online and offline scenarios, 25/25 checks, logged in
`.kiro/mcp-audit.md`. The 1 Dec audit fixes were spec-first too
(Requirements 11.8–11.10): the pre-vote tally leak was closed, dedup
landed before the prior weight dropped, and the hooks in `.kiro/hooks/`
gained teeth — a prior-guard hook runs Property 8 whenever the dilemma
bank or the prior table is edited, next to the test-on-save runner.
With MCP, all six Kiro features (specs, steering,
hooks, custom agents, MCP, property-based testing) are exercised in this
repo. The suite now runs **160 tests, all green**.

---

## Tech stack

| Concern | Choice |
|---|---|
| Framework | React 18 + TypeScript |
| Bundler | Vite 6 |
| Styling | Tailwind CSS 3 (custom haunted palette) |
| Fonts | Cinzel Decorative (display) + Inter (body) via Google Fonts |
| Testing | Vitest + fast-check (160 tests) |
| Persistence | `localStorage` for player state (no backend) |
| Crowd aggregate | Vercel serverless function + Upstash Redis (env-configured); Semantic Prior fallback offline |

---

## License

MIT © Aldi Ferdiansyah 2026 — see [LICENSE](./LICENSE).


Catatan: redeploy 1 Des 2026 — menerapkan kredensial REST Upstash untuk KV_REST_API_URL dan KV_REST_API_TOKEN.
