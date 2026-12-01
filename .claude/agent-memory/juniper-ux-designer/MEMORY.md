# Juniper memory

## Project state (2026-12-01)
- First-draft UX specs written: docs/ux/flows.md, screen-states.md, micro-interactions.md (~300-line budget requested by Ace).
- No docs/product/ or rules-spec existed then; I aligned with skills game-state-machine + blackjack-rules.
- IA settled by Ace: Play / Simulate tabs + Settings sheet (no separate Train area for the draft).

## User / lead preferences in interactions
- Prefers concise specs, Kit-buildable without guessing; no questions to user, list assumptions.
- Insurance keys: Y/N (Ace's call), not I.
- Component names: name the kind (e.g. "React Bits CountUp kind"); 21st.dev/React Bits likely unreachable from build env.

## My defaults (not yet confirmed by user)
- Hint ON / count OFF on first visit; bankroll 1,000 units; bet 1-100; chips 1/5/25.
- Coach feedback never red/never "wrong"; only blackjack celebrates.
- Offline: fall back to local shoe for whole session; toast once.
- Cancelled sim shows partial results if >= 1,000 hands.
