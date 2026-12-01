# MCP Audit Log — Haunted Verdict

**Tool:** Playwright MCP (configured in `.kiro/mcp.json`; the audit run below
was executed with Playwright driving headless Chromium, the same automation
the MCP server exposes to Kiro).
**Date:** 1 Dec 2026 · **Target:** local production build (`vite preview`,
1600×900) · **Scope:** Requirement 2.1 (blind vote) + Requirements 11–12
behaviour.

## Why this audit exists

Requirement 2.1 is the game's contract: BEFORE the player votes, the app
must not display vote counts, percentages, or popularity hints for today's
dilemma anywhere. The polish added two new pre-vote surfaces that could
break it — Verdi's controversy tell (derived from the live split!) and the
live-crowd prefetch — so the DOM itself was audited, not just the code.

## Method

Two scenarios, each in a fresh browser profile:

- **Scenario A — endpoint down:** every `/api/votes` request aborted.
  Verifies the Semantic Prior fallback end-to-end.
- **Scenario B — endpoint up:** `/api/votes` intercepted with a known real
  aggregate (40 A / 5 B). Verifies the Bayesian merge, the fire-and-forget
  vote POST, and Crypt Archive isolation.

In both: full visible-text scan of the pre-vote DOM, then a real click
through the wax-seal vote flow, then a Crypt Archive practice round.

## Findings — 25/25 checks passed

Pre-vote DOM (both scenarios):

- No percentage (`\d+%`) anywhere in the visible text before voting.
- No vote counts before voting.
- Today's dilemma + both options render; Verdi's whisper renders and
  contains **no digits and no `%`**; the whisper is side-symmetric by
  construction (unit-tested in `controversy.test.ts`).

Behaviour:

- Offline: reveal matched the Semantic Prior for today's dilemma exactly
  (43/57 after the player's B vote; sums to 100).
- Live: with a 40/5 real aggregate, the reveal matched
  prior ⊕ real ⊕ player vote exactly (66/34); the vote was POSTed
  fire-and-forget with the correct dilemma ID and choice.
- Crypt Archive: exactly 49 tombstones (today excluded); a practice round
  revealed percentages and stated nothing was recorded; the daily points
  total was byte-identical before and after practice (10 → 10), and the
  daily verdict still stood on return.

## Conclusion

No leakage found. The controversy tell is safe because it is a function of
the split's MARGIN only — swapping the two sides cannot change the whisper
— and because the pre-vote component tree never receives the split as
renderable data. Screenshots from the audit run (1600×900) are kept with
the submission materials.
