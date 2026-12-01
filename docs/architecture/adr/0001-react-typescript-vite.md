# 0001. React + TypeScript (strict) + Vite

Status: Accepted
Date: 2026-12-01
Deciders: Atlas (stack settled with Ace)

## Context
The UI must reuse 21st.dev and React Bits components (React-only), animate with Motion,
run a Web Worker for simulation and build to static files for Netlify.

## Decision
React 19 + TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)
+ Vite 8 with `@vitejs/plugin-react`. TypeScript pinned to `~6.0` until `typescript-eslint`
supports TS 7. Vitest for unit tests, Playwright for e2e. `@/` alias → `src/`. No router.

## Alternatives considered
- Next.js / Remix: server features we do not need; heavier for a static SPA.
- Svelte / Vue: lose direct use of 21st.dev and React Bits.
- TypeScript 7 (native): faster, but breaks the lint toolchain today.

## Consequences
Vite's native `new Worker(new URL(...), { type: "module" })` covers the simulation worker.
Vitest shares Vite config. Upgrade TS when `typescript-eslint` allows it (no ADR needed).
