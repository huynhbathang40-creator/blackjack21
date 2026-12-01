---
name: react-vite-typescript
description: Core stack conventions for the blackjack app - React + TypeScript (strict) + Vite project layout, module boundaries, component and hook conventions, Web Workers in Vite, environment variables and static build output for Netlify. Use when scaffolding the project, deciding where code lives, writing React components or configuring the build.
---

# React + Vite + TypeScript

## Project layout

```
src/
  engine/      pure TS game logic: hand values, rules, round reducer (no React, no DOM)
  shoe/        Shoe interface, ApiShoe, LocalShoe, rng
  strategy/    loaders for basic-strategy JSON, deviations, decision function
  counting/    counting systems, running/true count
  sim/         simulation runner + worker entry (sim.worker.ts)
  ui/          React: screens, components, hooks, motion presets
    components/ui/   shadcn components
  data/        JSON from Sully (strategy, counting systems), copied from docs/blackjack
  lib/         small shared utilities (cn, formatting)
tests/e2e/     Playwright
```

Dependency direction: `ui → sim/strategy/counting → engine/shoe`. `engine/` imports
nothing from the other folders.

## TypeScript
`"strict": true`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` where
practical. Model game states with discriminated unions; no `any`.

## React conventions
- Function components, named exports, one component per file.
- Game state via `useReducer` with the engine's reducer; UI never mutates game state.
- Side effects (API draws) in hooks (`useShoe`, `useRound`), not in components.
- Derive, don't duplicate state (e.g. hand totals computed from cards).

## Web Worker (simulation)

```ts
const worker = new Worker(new URL("../sim/sim.worker.ts", import.meta.url), { type: "module" });
worker.postMessage({ type: "run", config });
worker.onmessage = (e) => { /* progress | result */ };
```
Send progress at most every ~200 ms; support a `cancel` message.

## Env and build
- `import.meta.env.VITE_*` is public; never secret.
- `npm run build` → static `dist/`, served by Netlify. Use relative asset paths that
  work with the SPA redirect.
- Scripts: `dev`, `build`, `preview`, `test` (Vitest), `test:e2e` (Playwright),
  `lint`, `typecheck`.
