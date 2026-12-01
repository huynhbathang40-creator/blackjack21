---
name: game-state-machine
description: Models a blackjack round as a pure TypeScript state machine with a reducer - states, events, allowed transitions, split hands, insurance and peek, settlement, reshuffle between rounds, and how the UI and animations consume it. Use when designing or implementing round flow, game logic, player actions, or debugging illegal game states.
---

# Blackjack round state machine

## States

```ts
type Phase =
  | "betting"        // choose bet, rules locked for the round
  | "dealing"        // initial 4 cards
  | "insurance"      // dealer shows Ace and insurance enabled
  | "peek"           // dealer checks for blackjack (A or ten up)
  | "playerTurn"     // activeHandIndex points at the hand being played
  | "dealerTurn"
  | "settlement"
  | "roundOver";     // results shown; next: reshuffle check → betting
```

## Events
`PLACE_BET` · `DEAL` · `CARDS_DRAWN` · `TAKE_INSURANCE` / `DECLINE_INSURANCE` ·
`HIT` · `STAND` · `DOUBLE` · `SPLIT` · `SURRENDER` · `DEALER_DRAW` · `NEXT_ROUND` ·
`RESHUFFLE`.

## Rules for the reducer
- Pure function `(state, event) => state`. Card drawing is async: a hook draws from
  the `Shoe`, then dispatches `CARDS_DRAWN` with the cards. The reducer never calls the API.
- Each state exposes `legalActions(state)`; the UI renders buttons from it and the
  reducer rejects anything not in it (return state unchanged plus an error flag).
- **Hands:** `player.hands: Hand[]`, each with `cards`, `bet`, `status`
  (`playing | stood | busted | doubled | surrendered | blackjack`), `fromSplit`.
  Split creates two hands each with the original bet; split aces receive one card each
  and auto-stand (unless `hitSplitAces`).
- Blackjack only on an unsplit two-card hand.
- Natural check order: dealer peek → if dealer blackjack, settle immediately (player
  blackjack pushes); else player blackjack pays at once.
- Dealer turn only if at least one hand is not busted/surrendered.
- Reshuffle check happens in `roundOver → betting`, using rules `penetration` and
  `shoe.remaining()`; never mid-round.

## Settlement
Compute per hand: `+bet × payout` for wins (1 or `blackjackPayout`), `0` push,
`-bet` loss, `-bet/2` surrender; insurance settled separately. Return a
`RoundResult` used by stats, counting and the simulation.

## UI and animation
The reducer moves instantly; the UI animates from the previous to the new state
(see `motion-and-animation`). Simulations call the same reducer with a synchronous
`LocalShoe`, with no React and no delays.

## Tests (table-driven, with Hawk)
Every transition, every illegal action rejected, split aces, dealer blackjack vs.
player blackjack, double after split on/off, surrender only on first two cards.
