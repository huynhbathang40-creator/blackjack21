# 0003. One Shoe interface: ApiShoe, LocalShoe, FallbackShoe

Status: Accepted
Date: 2026-12-01
Deciders: Atlas (consulted: Sully, Sigma)

## Context
Interactive play should use the Deck of Cards API (real shuffles, card art). Simulations
need millions of fast, reproducible draws, and e2e tests run without network access.

## Decision
A single async `Shoe` interface (interfaces §6). `ApiShoe` wraps the API (max 1 retry,
4 s timeout per request, ~5 s total budget, deck id cached in `localStorage`, always reshuffled on load, no piles).
`LocalShoe` uses mulberry32 + Fisher–Yates, implements `Shoe` and `SyncShoe`, and emits
API-format cards. `FallbackShoe` serves from `ApiShoe` and permanently swaps to `LocalShoe`
on the first `ShoeError`, notifying the UI. `?shoe=local&seed=N` forces a seeded LocalShoe.
`generation` increments on every shuffle so counters can reset.

## Alternatives considered
- API only: unusable for simulation, untestable offline.
- Local only: loses the product's API integration and card art.
- Netlify proxy for the API: not needed (CORS is open); see 0006.

## Consequences
Engine, strategy and counting never know the source. The UI must render cards without
images. Mid-round fallback starts a fresh local shoe (count resets); acceptable for a trainer.
