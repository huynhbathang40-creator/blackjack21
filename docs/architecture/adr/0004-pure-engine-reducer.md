# 0004. Pure-TS engine with a reducer-based round state machine

Status: Accepted
Date: 2026-12-01
Deciders: Atlas (consulted: Sully, Hawk)

## Context
The same rules must drive the animated table and a worker that plays millions of rounds.
Card draws are async in play and sync in simulation.

## Decision
`engine/` is pure TypeScript (no React, DOM, fetch, `Math.random`). `roundReducer(state,
event)` plus `legalActions(state)` (interfaces §4–5). The reducer never draws: it sets
`pendingDraw {count, target}` and the caller answers with `CARDS_DRAWN` (`useRound` in the
UI, `playRoundSync` in the worker). Phases: betting, dealing, insurance, playerTurn,
dealerTurn, roundOver. Peek and settlement resolve inside transitions; dealer draws reuse
`CARDS_DRAWN`; reshuffle is a hook concern between rounds. UI state: `useReducer` + React
context; no state library.

## Alternatives considered
- Separate `peek`/`settlement` phases and `DEALER_DRAW`/`RESHUFFLE` events (skill draft):
  more states with no resting behaviour; dropped for simplicity.
- XState: capable, but a dependency and a learning curve for 6 phases.
- Zustand/Redux: no cross-tree state that context cannot handle.

## Consequences
Engine is table-testable in Vitest; UI animates from previous to next state. Adding a rule
variant touches `RulesConfig`, the reducer and tests (interface change → new ADR).
