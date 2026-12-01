---
inclusion: always
---

# Haunted Verdict — Haunted UI Style Guide

Apply this guide to every component, every time. The haunted costume is the
product's identity, not decoration.

## Palette
- Background: Midnight #14101F; cards: Crypt Purple #241B3A.
- Primary accent: Candlelight #FFB347 (streak, highlights, primary buttons).
- Text: Ghost White #F4F1EA; secondary text: Fog Grey #9A93AD.
- Majority/success: Ectoplasm #8FE388. Minority/warning: Blood Moon #E5484D
  (sparingly).

## Typography
- Display/headings and the dilemma question: a gothic display serif
  (e.g. "Cinzel Decorative", Google Fonts).
- Body, buttons, numbers: a clean readable sans (e.g. "Inter" or system sans).
- Dilemma text is large (28px+ on desktop). Spooky never beats readable.

## Motifs and motion
- Candle with a gentle flicker animation represents the streak (lit = streak
  > 0, unlit grey = 0).
- Tombstone-rounded cards, soft fog gradient at the screen's bottom edge,
  faint floating ember particles.
- Verdict reveal: split bars grow with a CSS transition.
- Gentle motion only. No jump scares, no flashing, no gore.

## Mascot
Verdi, a small round ghost (simple SVG). Expressions: hopeful (pre-vote),
cheering (majority), consoling (minority).

## Voice
Playful-spooky, family-friendly. Jokes live in verdict lines and dilemmas,
never in instructions or error messages.

## Blind-vote integrity (hard rules — audit fix, 1 Dec 2026)

The blind vote is the product's core promise, and it binds at EVERY
layer, not just the rendered DOM:

- **Never fetch tallies before commit.** No code path may request the
  vote aggregate before the player has voted: no prefetch on mount, no
  background refresh, no "warm-up" GET. The client's first network call
  is the vote POST itself, and the aggregate arrives only as that POST's
  response. (This rule exists because a prefetch once leaked raw counts
  into DevTools → Network while the DOM looked perfectly blind.)
- **Verdi's whisper reads the Semantic Prior ONLY** — never the live
  split. The tell may describe how divided the room is expected to be;
  it must never be evidence about actual votes cast.
- **No numbers before commit, anywhere**: no percentages, no counts, no
  bar widths, no aria-labels carrying the split. After the player has
  voted, the full split is shown — never hide it then.

## Never
- Generic purple-gradient "AI app" styling, stock clipart collages, dark
  patterns, or hiding the vote percentages AFTER the player has voted.
- Fetching or rendering tallies BEFORE the player has voted (see
  Blind-vote integrity above).
