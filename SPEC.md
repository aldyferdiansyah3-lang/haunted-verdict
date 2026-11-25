# Haunted Verdict — Game Spec

**Project:** Haunted Verdict
**Hackathon:** Kiroween 2026 (Devpost) — **Category: Costume Contest**
**One-liner:** A daily haunted majority-guess game. One spooky dilemma a day. Pick a side, blind — then see how the haunted crowd voted, earn points for calling the majority, and keep your candle streak burning.
**Builder:** Aldi Ferdiansyah (solo, Devpost: masaldie71)
**Status:** PREPARATION ONLY — no code yet. The game itself must be written from scratch with Kiro during the hackathon window (submission period 30 Oct – 4 Dec 2026 PT; deadline **Sat 5 Dec 2026, 05:00 WIB**). This spec is the input for Kiro's spec-driven workflow (see BUILD-PLAN.md).

> Design note: Haunted Verdict reuses the *game pattern* of Boy's earlier daily-vote game (blind A/B vote, streaks, deterministic daily rotation) but is a **brand-new codebase, new platform (standalone web app, not Reddit/Devvit), new theme, new dilemma bank**. No code is copied. This matters for the Kiroween "new project built with Kiro" rule.

---

## 1. Why this game (judging alignment)

Kiroween stage-2 criteria are 20% each. The spec is designed against them:

| Criterion | How Haunted Verdict answers it |
|---|---|
| Potential Impact | A daily ritual game anyone can play in 10 seconds; a fresh dilemma every day gives a reason to return. No sign-up, no install. |
| Technological Implementation | Built spec-first with Kiro (specs, steering, hooks, custom agents, property-based tests). Deterministic daily rotation + seeded crowd model with provable invariants. |
| Design | Costume Contest is *about* the costume: a coherent haunted visual identity (palette, type, mascot, motion) applied to every screen — the spooky layer makes the game more fun, not just darker. |
| Innovation / Idea | "Guess the crowd" instead of trivia: the player predicts the community, not a fact. The crowd itself is the opponent. |
| Presentation | A full round (open → vote → reveal → streak → leaderboard) demos cleanly in under 60 seconds of video. |

## 2. Core loop

1. Player opens the app. Today's dilemma is shown — one spooky question, two big choices (A and B). **No percentages anywhere.** The vote is blind.
2. Player taps A or B. **One vote per day. It cannot be changed.**
3. The verdict is revealed with an animated percentage split: the player's pick is marked, and the game announces whether they **called the majority**.
4. Scoring: **+10 points** if the player's side is the majority after their vote is counted. **+5 points** on an exact tie ("The spirits are split"). **+0** if the crowd went the other way.
5. Streak: the **candle streak** grows by 1 on a correct majority call. A tie keeps the candle lit but does not grow it. A wrong call or a missed day blows the candle out (streak resets to 0).
6. Player can view the **leaderboard** (top 5 + their own row) and **Yesterday's Verdict** (yesterday's final split and how they did).
7. A countdown shows the time until the next dilemma (midnight UTC). Come back tomorrow.

## 3. Rules (normative)

- **Day boundary:** the game day is the **UTC date**. Every player worldwide gets the same dilemma on the same UTC day.
- **Dilemma rotation:** deterministic. `index = (days since 1970-01-01 UTC) mod bankSize`. Same date → same dilemma, on every device, with no server involved.
- **One vote per day:** enforced in the data layer, not just the UI. After voting, the vote buttons are replaced by the result state for the rest of the UTC day. Refreshing the page must not allow a second vote.
- **Blind vote:** percentages, vote counts, and any hint of the split must not be visible anywhere before the player votes (including the leaderboard screen and yesterday card for *today's* dilemma).
- **Majority:** after the player's vote is added to the crowd totals, the side with more votes is the majority. Equal totals = tie.
- **Scoring:** majority call +10; tie +5; minority call +0. Points are never subtracted and the total never goes negative.
- **Streak:** correct call → +1. Tie → unchanged. Wrong call → 0. No play on a UTC day → 0 (checked lazily: when the player next opens the app, if their last played date is not yesterday or today, the streak is already out).
- **Best streak** is also tracked and shown on the leaderboard screen.
- **Persistence:** all player state lives in the browser (localStorage). Clearing site data resets the player — acceptable for v1, and the How to Play screen says so in one friendly line.
- **No accounts, no tracking, no ads.** The game must be fully playable by judges with zero setup.

## 4. The crowd model (how percentages work without a backend)

The game ships **local-first** so it always works — for judges, offline, anywhere:

- Every dilemma has a **seeded crowd baseline**: a deterministic pair of vote counts generated from a hash of the dilemma's ID (same dilemma → same baseline, on every device, forever). Baselines are generated to land in a believable 35/65 … 65/35 band — landslides are boring, coin flips are fun.
- When the player votes, their vote is added to the baseline and the final percentages are computed from the merged totals. The player's own history therefore always agrees with what they saw.
- The crowd layer sits behind a small `CrowdProvider` interface (`getSplit(dilemmaId)`, `addVote(dilemmaId, choice)`). The v1 implementation is the seeded local provider. **Stretch goal (only if time remains):** a shared-counter provider (e.g. a free-tier key-value store behind one tiny serverless function) so percentages become truly global; the interface means nothing else in the app changes.
- The leaderboard's other four seats are **rival spirits** — named ghost personas whose scores are also deterministic functions of the date (they gain 0/5/10 points per day by a seeded pattern, and never gain points for a day that hasn't happened). This makes the top-5 board alive from day one and identical for every player who started on the same day. The player's row is always their real score.

## 5. Screens

### 5.1 Today's Dilemma (home — the only screen that matters)
- Header: game logo/title, **candle streak** (flame icon + number; grey/unlit at 0), **total points**.
- Date line: "Night of Tuesday, 25 November" style — the UTC date, phrased spookily ("Tonight's dilemma").
- Dilemma card: the question in display type; two large choice buttons **A** and **B** (full-width on mobile, side-by-side on desktop). Buttons show *only* the choice text — no counts, no percentages, no "trending" hints.
- Small print under the card: "One vote per night. Choose wisely — the crowd is watching."
- Link/row to Leaderboard and Yesterday's Verdict; a "How to play" link.
- **After voting (same screen, result state):** animated split bars with percentages and vote counts, the player's side badged "Your call"; verdict banner — one of:
  - Majority: "👻 You read the spirits right! **+10**"
  - Tie: "🕯️ The spirits are split. **+5**"
  - Minority: "🦇 The crowd went the other way. The candle gutters…" (+0)
  - Updated streak + total; countdown to the next dilemma ("Next haunting in 07:12:33"); a **Share** button (copies a text result / uses Web Share API where available).
- **First-visit state:** a one-line welcome from the mascot; no tutorial wall — the game teaches itself.
- **Missed-day return state:** if the streak died while away, the candle shows unlit with a gentle line ("Your candle went out while you were gone. Light it again tonight.").

### 5.2 Leaderboard
- Title "Hall of Haunts". Top 5 rows: rank, spirit name (or "You"), points, current streak.
- The four rival spirits have fixed names/personas (e.g. "Madame Zora 🔮", "The Headless Regular 🎃", "Count Snackula 🧛", "Banshee Brenda 👻") — final names live in the data file, not the code.
- If the player is outside the top 5, their row is pinned below the list with their real rank.
- Player's **best streak** shown at the bottom.
- No percentages for today's dilemma anywhere on this screen (blind-vote rule).

### 5.3 Yesterday's Verdict
- Yesterday's dilemma, the final split (percentages + counts), and — if the player played — their call and points earned.
- If the player didn't play yesterday: the split still shows, with "You missed this haunting."
- On the very first day after install (no yesterday data): friendly empty state ("No verdict yesterday — the haunting begins tonight.").

### 5.4 How to Play (modal or simple page)
- Three steps, one line each: **1.** Read tonight's dilemma. **2.** Pick a side — you only see the crowd after you choose. **3.** Call the majority to earn +10 and feed your candle streak.
- Notes: new dilemma at midnight UTC; progress is saved in this browser.

### 5.5 Stretch (only if core is done and polished)
- **Haunt History:** a simple list of past days played (date, dilemma, your call, points).
- **Real global crowd** via the `CrowdProvider` swap (§4).

## 6. Visual identity (the "costume" — this is the category)

- **Palette:** Midnight `#14101F` (background), Crypt Purple `#241B3A` (cards), Candlelight `#FFB347` (primary accent / streak), Ghost White `#F4F1EA` (text), Ectoplasm `#8FE388` (success / majority), Blood Moon `#E5484D` (minority / warnings, sparingly), Fog Grey `#9A93AD` (secondary text).
- **Typography:** a gothic display serif for the title and dilemma question (e.g. "Cinzel Decorative" or similar Google Font), a clean readable sans for body and buttons. Dilemma text must stay large and legible — spooky never beats readable.
- **Motifs:** candle with a live flicker animation for the streak; soft fog gradient at the bottom of the screen; subtle floating dust/ember particles; rounded "tombstone" cards. Motion is gentle (flicker, fade, bar-grow on reveal) — no jump scares, no flashing.
- **Mascot:** a small round ghost — **Verdi, the Verdict Ghost** — who reacts: hopeful before the vote, cheering on a majority call, consoling on a miss. Simple SVG/CSS ghost, three expressions.
- **Voice:** playful-spooky, never actually frightening; jokes land in the dilemma bank and verdict lines, not in instructions.
- **Don'ts:** no generic purple-gradient "AI app" look, no stock Halloween clipart collage, no blood/gore, no jump scares, nothing that needs a content warning.

## 7. Data model

Stored under one localStorage key, e.g. `haunted-verdict-v1`, as a single JSON object:

```ts
interface Dilemma {
  id: string;            // "hv-001" … stable, never reused
  question: string;      // English
  optionA: string;
  optionB: string;
  tag: string;           // e.g. "ghosts", "candy", "monsters" — for variety checks
}

interface CrowdSplit { votesA: number; votesB: number; }  // baseline, derived from hash(dilemma.id)

interface PlayRecord {
  date: string;          // UTC date "2026-12-01"
  dilemmaId: string;
  choice: 'A' | 'B';
  result: 'majority' | 'tie' | 'minority';
  pointsEarned: number;  // 10 | 5 | 0
  splitA: number;        // final percentages as shown to the player (integers, sum 100)
  splitB: number;
}

interface PlayerState {
  totalPoints: number;
  currentStreak: number;
  bestStreak: number;
  lastPlayedDate: string | null;   // UTC date of most recent vote
  history: Record<string, PlayRecord>;  // keyed by UTC date
}

interface RivalSpirit {
  name: string;
  emoji: string;
  // score on a date is derived deterministically: baseScore + sum of daily gains up to that date
  baseScore: number;
  seed: string;          // feeds the deterministic daily-gain function
}
```

Derived, never stored: today's dilemma (from date), crowd baselines (from dilemma ID hash), rival scores (from date + seed), yesterday's record (history lookup), time-to-midnight countdown.

## 8. Correctness properties (for property-based tests with Kiro)

1. For any UTC date, the selected dilemma is always the same for the same date, and cycles through the whole bank before repeating.
2. A player can never have two PlayRecords for the same date.
3. Points earned are always one of 0, 5, 10; totalPoints always equals the sum of pointsEarned over history.
4. currentStreak never goes negative and never exceeds the number of days played.
5. Displayed percentages are integers in [0,100] and always sum to exactly 100.
6. Crowd baselines are stable: the same dilemma ID always yields the same baseline split, within the 35–65 band per side.
7. Rival spirit scores never decrease from one day to the next, and never include gains for future dates.

## 9. Tech stack

- **React + Vite + Tailwind CSS**, TypeScript. Single-page static app — no server required for v1.
- **Hosting:** Vercel (free) from the public GitHub repo; Netlify or GitHub Pages as fallbacks.
- **Repo:** public GitHub repo `haunted-verdict` under Boy's account `aldyferdiansyah3-lang`, MIT license, with the `/.kiro` folder committed at the root (**never** in `.gitignore` — Kiroween disqualifies submissions that hide it).
- **Kiro usage (planned, and written up honestly at submit time):** spec-driven development (this spec → `.kiro/specs/` requirements/design/tasks), a steering doc for the haunted UI style, an agent hook that runs tests on save, a custom "dilemma-writer" agent for reviewing the bank, and property-based tests for §8.

## 10. Out of scope for v1

Accounts/login, payments, push notifications, real-time multiplayer, sound effects, languages other than English, native apps. Anything in §5.5 is stretch-only.
