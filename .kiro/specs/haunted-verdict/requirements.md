# Requirements Document

## Introduction

Haunted Verdict is a daily haunted majority-guess web game. Each UTC day, every
player sees the same spooky dilemma with two choices (A and B). The player votes
once, blind — no percentages are visible before voting. After voting, the crowd
split is revealed; the player earns +10 points for calling the majority, +5 on an
exact tie, and +0 otherwise. Correct calls grow a "candle streak". A top-5
leaderboard and a "Yesterday's Verdict" view complete the loop. The app is a
client-only web app (React + Vite + Tailwind CSS, TypeScript) with all player
state in localStorage; it must be fully playable with no account and no server.

## Glossary

- **Player**: the person using the app in their browser.
- **Game Day**: a UTC calendar date. The day boundary is midnight UTC.
- **Dilemma**: one spooky question with two choices, option A and option B.
- **Dilemma Bank**: the fixed list of dilemmas shipped with the app.
- **Crowd Baseline**: a deterministic pair of vote counts derived from a
  dilemma's ID, representing the crowd's votes before the player votes.
- **Verdict**: the final percentage split for a dilemma after the player's vote
  is added to the Crowd Baseline.
- **Candle Streak**: the count of consecutive Game Days on which the player
  called the majority.
- **Rival Spirit**: a named ghost persona on the leaderboard whose score is a
  deterministic function of the date.
- **Play Record**: the stored result of one Game Day's vote for the player.

## Requirements

### Requirement 1: Daily Dilemma Display

**User Story:** As a player, I want one new spooky dilemma every day, so that I
have a reason to return daily.

#### Acceptance Criteria

1. WHEN the player opens the app, THE SYSTEM SHALL display the dilemma selected
   for the current Game Day.
2. THE SYSTEM SHALL select the dilemma deterministically using
   index = (days since 1970-01-01 UTC) mod (number of dilemmas in the Dilemma
   Bank).
3. WHEN two players open the app on the same Game Day on different devices, THE
   SYSTEM SHALL present the same dilemma to both players.
4. THE SYSTEM SHALL display the current Game Day date and a live countdown to
   the next midnight UTC after the player has voted.

### Requirement 2: Blind Voting

**User Story:** As a player, I want to vote without seeing the crowd split
first, so that my call is my own prediction.

#### Acceptance Criteria

1. BEFORE the player votes on a Game Day, THE SYSTEM SHALL NOT display vote
   counts, percentages, or popularity hints for that day's dilemma anywhere in
   the app.
2. WHEN the player selects option A or option B, THE SYSTEM SHALL record
   exactly one vote for that Game Day.
3. WHEN the player has already voted on a Game Day, THE SYSTEM SHALL NOT offer
   the vote controls again for that Game Day, including after a page refresh.
4. THE SYSTEM SHALL enforce the one-vote-per-day rule in the data layer, not
   only in the user interface.

### Requirement 3: Verdict Reveal and Scoring

**User Story:** As a player, I want to see the crowd verdict and earn points
when I call the majority, so that each vote feels rewarding.

#### Acceptance Criteria

1. WHEN the player votes, THE SYSTEM SHALL add the player's vote to the Crowd
   Baseline and display the final percentage split for both options, with the
   player's option clearly marked.
2. IF the player's option has strictly more votes than the other option after
   the player's vote is counted, THEN THE SYSTEM SHALL award 10 points and
   report a majority call.
3. IF both options have equal votes after the player's vote is counted, THEN
   THE SYSTEM SHALL award 5 points and report a tie ("the spirits are split").
4. IF the player's option has fewer votes, THEN THE SYSTEM SHALL award 0
   points.
5. THE SYSTEM SHALL display percentages as integers that sum to exactly 100.
6. THE SYSTEM SHALL never subtract points; the player's total SHALL never go
   below 0.

### Requirement 4: Candle Streak

**User Story:** As a player, I want a streak that grows when I call the
majority on consecutive days, so that I am motivated to play daily.

#### Acceptance Criteria

1. WHEN the player makes a majority call, THE SYSTEM SHALL increase the Candle
   Streak by 1.
2. WHEN the result is a tie, THE SYSTEM SHALL leave the Candle Streak
   unchanged.
3. WHEN the player makes a minority call, THE SYSTEM SHALL reset the Candle
   Streak to 0.
4. WHEN the player opens the app and their last played Game Day is neither
   today nor yesterday, THE SYSTEM SHALL treat the Candle Streak as 0.
5. THE SYSTEM SHALL track and display the player's best streak.
6. THE SYSTEM SHALL display the Candle Streak with a candle/flame motif; an
   unlit state SHALL be shown when the streak is 0.

### Requirement 5: Leaderboard

**User Story:** As a player, I want to see a top-5 leaderboard, so that I can
compare myself against the haunted crowd.

#### Acceptance Criteria

1. THE SYSTEM SHALL display the top 5 leaderboard rows ranked by points,
   including Rival Spirits and the player when the player qualifies.
2. IF the player ranks below the top 5, THEN THE SYSTEM SHALL pin the player's
   own row below the list with their real rank.
3. THE SYSTEM SHALL derive each Rival Spirit's score deterministically from
   the date, so the board is identical for players who started on the same day.
4. THE SYSTEM SHALL NOT reveal today's dilemma split anywhere on the
   leaderboard screen before the player votes.

### Requirement 6: Yesterday's Verdict

**User Story:** As a player, I want to see yesterday's final verdict, so that
I can check how the crowd decided and how I did.

#### Acceptance Criteria

1. THE SYSTEM SHALL display yesterday's dilemma with its final percentage
   split.
2. IF the player voted yesterday, THEN THE SYSTEM SHALL display the player's
   choice and the points they earned.
3. IF the player did not vote yesterday, THEN THE SYSTEM SHALL still display
   the split and note that the player missed that day.
4. IF no yesterday data exists (first day of use), THEN THE SYSTEM SHALL show
   a friendly empty state.

### Requirement 7: Persistence

**User Story:** As a player, I want my points, streak, and history saved, so
that I do not lose progress when I close the app.

#### Acceptance Criteria

1. THE SYSTEM SHALL persist total points, Candle Streak, best streak, last
   played date, and one Play Record per Game Day in browser localStorage.
2. WHEN the app reloads, THE SYSTEM SHALL restore the persisted state exactly.
3. IF the stored data is missing or corrupted, THEN THE SYSTEM SHALL start
   from a fresh state without crashing.

### Requirement 8: Crowd Baseline

**User Story:** As a player, I want believable crowd splits, so that the
verdict feels like a real community decided.

#### Acceptance Criteria

1. THE SYSTEM SHALL derive each dilemma's Crowd Baseline deterministically
   from the dilemma's ID; the same ID SHALL always produce the same baseline.
2. THE SYSTEM SHALL generate baselines in which each side holds between 35%
   and 65% of the baseline votes.
3. THE SYSTEM SHALL isolate crowd data behind a CrowdProvider interface with
   operations to read a dilemma's split and to add a vote, so a shared backend
   can replace the local provider without changing game logic.

### Requirement 9: Sharing and Help

**User Story:** As a player, I want to share my result and learn the rules
quickly, so that I can invite friends and play correctly.

#### Acceptance Criteria

1. AFTER the verdict is revealed, THE SYSTEM SHALL offer a share action that
   produces a short text with the dilemma, the player's call, the split, and
   their points (Web Share API where available, clipboard fallback).
2. THE SYSTEM SHALL provide a How to Play view explaining the loop in three
   steps, the midnight-UTC rollover, and that progress is stored in the
   browser.

### Requirement 10: Haunted Visual Identity

**User Story:** As a player, I want a polished haunted atmosphere, so that the
game feels like a memorable Halloween experience rather than a generic poll.

#### Acceptance Criteria

1. THE SYSTEM SHALL apply the haunted style guide (see steering doc
   `haunted-ui.md`) consistently to every screen: midnight palette, candlelight
   accent, gothic display type for headings, legible body type.
2. THE SYSTEM SHALL include the Verdi ghost mascot with at least three
   expressions: hopeful (before voting), cheering (majority call), consoling
   (minority call).
3. THE SYSTEM SHALL animate the verdict reveal (growing split bars) and the
   candle flicker, using gentle motion only — no jump scares and no flashing.
4. THE SYSTEM SHALL remain fully usable on a narrow mobile viewport.

### Requirement 11: Live Crowd Aggregation (Polish, Dec 2026)

**User Story:** As a player, I want the crowd split to come from real human
votes informed by the dilemma's content, so that calling the majority is a
genuine read of other people — not of a hash function.

#### Acceptance Criteria

1. THE SYSTEM SHALL ship a Semantic Prior for every dilemma in the Dilemma
   Bank: an estimated majority split derived from the dilemma's CONTENT
   (question and both options), stored as data. The prior SHALL NOT be
   derived from the dilemma's ID.
2. WHEN two dilemmas have different content, THE SYSTEM SHALL be capable of
   assigning them different Semantic Priors; WHEN a dilemma's content changes,
   its prior SHALL be re-estimated from the new content.
3. THE SYSTEM SHALL expose a thin serverless votes endpoint that accepts one
   anonymous vote (dilemma ID + choice A/B) and returns the aggregate of real
   votes per dilemma. THE SYSTEM SHALL validate the dilemma ID against the
   Dilemma Bank and the choice against {A, B}, and SHALL reject anything
   else. No account or login SHALL be required (zero-auth is preserved).
4. WHEN the endpoint is reachable, THE SYSTEM SHALL combine real votes with
   the Semantic Prior using Bayesian smoothing (the prior acts as a fixed
   pseudo-count weight), so the displayed split moves monotonically with real
   votes and never collapses to 100–0 on the first vote of a day.
5. WHEN the endpoint is unreachable or too slow (strict timeout), THE SYSTEM
   SHALL fall back to the local Semantic Prior automatically; the game SHALL
   remain fully playable offline with no loading dead-ends.
6. THE PLAYER'S vote SHALL be committed to the endpoint as part of the
   vote action, bounded by the strict timeout in criterion 5; the
   aggregate returned by that commit SHALL be the aggregate revealed.
   A network failure SHALL NOT change the player's record, points, or
   streak — on failure the local verdict SHALL fall back to the Semantic
   Prior and proceed identically. (Amended 1 Dec 2026: the original
   fire-and-forget-after-verdict flow, combined with a mount-time
   prefetch, leaked the tally before the vote — see criterion 8.)
7. THE pure game core (`applyVote`) SHALL remain synchronous and pure; live
   data SHALL enter only through the CrowdProvider boundary, injected by the
   app layer. The seven original Correctness Properties SHALL keep passing
   unchanged.
8. BEFORE the player commits a vote, THE SYSTEM SHALL NOT request the
   vote aggregate over the network — no prefetch, no read path; the
   client's first network call SHALL be the vote commit itself, and
   Verdi's controversy tell (Requirement 12.1) SHALL be computed from
   the Semantic Prior only, never from live votes. (Added 1 Dec 2026,
   multi-brain audit: the blind vote must hold at the network layer,
   not only in the DOM.)
9. THE endpoint SHALL count at most one vote per (IP, dilemma) per 24
   hours (server-side dedup); a repeat vote SHALL return the unchanged
   aggregate marked as not counted. Only with dedup in place SHALL the
   prior's pseudo-count weight be small (10), so a small bloc of real
   players can overturn it. (Added 1 Dec 2026.)
10. THE endpoint's aggregate responses SHALL name the active storage
    adapter (`store: "redis" | "memory"`), so storage claims are
    verifiable from the responses themselves. (Added 1 Dec 2026.)

### Requirement 12: Costume as Function (Polish, Dec 2026)

**User Story:** As a player, I want the haunted elements to change how I
play — not just how the page looks — so the costume earns its place.

#### Acceptance Criteria

1. BEFORE the player votes, Verdi SHALL whisper a "controversy tell": a
   qualitative hint of how divided the crowd is (derived from the current
   split's margin) that NEVER reveals which side is ahead and NEVER shows
   numbers (Requirement 2.1 still holds).
2. THE SYSTEM SHALL shroud the vote options in candlelight fog that lifts
   where the player's pointer or focus rests, reinforcing that the vote is
   blind; WHEN the player locks a choice, THE SYSTEM SHALL stamp a wax-seal
   animation on the chosen option before the reveal.
3. THE SYSTEM SHALL provide a Crypt Archive: past dilemmas presented as
   tombstones that the player may open in a practice mode. Practice SHALL
   run entirely in memory and SHALL NOT read or write the daily Play
   Records, points, or Candle Streak.
4. AFTER the verdict is revealed, THE SYSTEM SHALL offer a spoiler-free
   share text (Wordle-style): date, result emoji, points, and streak only —
   no dilemma text, no chosen option, no percentages.
5. THE SYSTEM SHALL offer an optional ambience toggle (Web Audio, generated
   in-browser, no audio assets) that is silent by default.
