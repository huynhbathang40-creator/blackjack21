---
name: responsible-gaming-compliance
description: Keeps the Blackjack Strategy Lab framed as a free educational simulator - disclaimer wording, banned claims, no real money or prizes, responsible-gambling messaging and fair use of the Deck of Cards API. Use when writing product copy, onboarding, marketing text, results wording, or reviewing anything a user will read.
---

# Responsible-gaming framing

## Non-negotiables
- No real money: no deposits, wagers, prizes, cash-out, or anything exchangeable for value.
- Chips are play units with no value. Label them "units" or "play chips".
- No accounts are required, and no personal data is collected for the proof of concept.

## Disclaimer (footer and About; short form in onboarding)

> Blackjack Strategy Lab is a free educational simulator. No real money is involved.
> Results from simulations don't guarantee results in a real casino, and casinos may
> refuse service to card counters. If gambling stops being fun, help is available.

Link "help is available" to a recognised resource (for example the National Council
on Problem Gambling, ncpgambling.org, 1-800-GAMBLER in the US). Ask Morgan or the user
which region to target before adding regional resources.

## Wording rules

| Don't write | Write instead |
|---|---|
| "Beat the casino" / "Guaranteed win" | "Test how strategies perform over many hands" |
| "Make money with counting" | "See how counting changes the expected edge" |
| "You won $500" | "+500 units" |
| "Risk-free profit" | (never) |

- Always show simulation results with their margin of error.
- Say plainly that the house has the edge under basic strategy.

## API fair use
Be polite to deckofcardsapi.com: reuse a `deck_id`, never use it for bulk simulation
(that runs on the local shoe), and handle failures without retry storms.
