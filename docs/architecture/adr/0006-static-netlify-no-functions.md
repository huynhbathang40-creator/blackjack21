# 0006. Static hosting on Netlify, no Functions for the proof of concept

Status: Accepted
Date: 2026-12-01
Deciders: Atlas (consulted: Skye)

## Context
Netlify is the only host. The app needs no secrets, accounts or server state; the Deck of
Cards API is keyless and CORS-enabled.

## Decision
`npm run build` → static `dist/`, SPA fallback redirect, no Netlify Functions or Edge
Functions. Persistence is `localStorage` only (settings, bankroll, deck id). Skye owns
`netlify.toml` (build, headers, CSP allowing `deckofcardsapi.com` for `connect-src`/`img-src`).

## Alternatives considered
- Function proxy to the API: adds cold starts and a failure point; CORS makes it unnecessary.
- Server-side simulation: the browser worker is fast enough and free.

## Consequences
Zero server cost and simple deploy previews. Any future Function (e.g. sharing results)
needs its own ADR. If the public API becomes unreliable, the fallback to LocalShoe covers play.
