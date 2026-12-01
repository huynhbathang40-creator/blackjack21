# Architecture overview: Blackjack Strategy Lab (first draft)

Owner: Atlas · Status: Accepted for first draft · Date: 2026-12-01
Types referenced here are defined in [interfaces.md](interfaces.md). Decisions are in
[adr/](adr/README.md).

## 1. Shape of the system

A static single-page app. No server code. Three views: **Play**, **Simulate**, **Settings**.

```
 Browser
 ┌──────────────────────────────────────────────────────────────────────┐
 │ ui/ (React)                                                           │
 │   screens ── hooks (useRound, useShoe, useCount, useSettings,         │
 │                     useBankroll, useSimulation)                       │
 │      │            │                    │                              │
 │      ▼            ▼                    ▼ postMessage                  │
 │  strategy/    engine/ reducer      sim/sim.worker.ts ── sim/runner    │
 │  counting/    (pure TS)                  │ uses engine + LocalShoe     │
 │      │            ▲                      │ + strategy + counting       │
 │      └────────────┤                                                   │
 │               shoe/ (ApiShoe | LocalShoe behind FallbackShoe)         │
 └──────────────────────────────│───────────────────────────────────────┘
                                ▼ fetch (CORS, no key)
                     https://deckofcardsapi.com/api/
```

## 2. Folder structure

```
/
  index.html
  vite.config.ts            # react(), tailwindcss(), alias @ -> src, worker.format "es"
  tsconfig.json             # strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes
  eslint.config.js
  vitest.config.ts          # or `test` block in vite.config.ts; environment per file
  playwright.config.ts      # webServer: `npm run build && npm run preview`, baseURL with ?shoe=local&seed=42
  components.json           # shadcn; aliases below
  scripts/sync-data.mjs     # copies docs/blackjack/*.json -> src/data/
  src/
    main.tsx                # createRoot, imports ui/styles/globals.css
    engine/                 # PURE TS. Imports nothing outside engine/.
      cards.ts              # Card, Rank, rankOf, cardPoints, isTenValue, SUITS, VALUES
      hand.ts               # handValue, isBlackjack, isPair, isBusted
      rules.ts              # RulesConfig, DEFAULT_RULES, normalizeRules
      types.ts              # Hand, HandStatus, Phase, RoundState, GameEvent, RoundResult
      reducer.ts            # roundReducer(state, event) => state
      legal.ts              # legalActions(state)
      dealer.ts             # dealerShouldHit(cards, rules)
      settle.ts             # settleRound(state) => RoundResult
      visible.ts            # visibleCards(state) (for counting)
      cutCard.ts            # needsReshuffle(remaining, total, penetration)
      index.ts              # public barrel
    shoe/                   # imports engine/ (types + helpers) only
      types.ts              # Shoe, SyncShoe, ShoeError, ShoeSource
      rng.ts                # mulberry32, shuffleInPlace
      deck.ts               # buildCards(decks): Card[] in API format
      LocalShoe.ts          # implements Shoe & SyncShoe
      ApiShoe.ts            # implements Shoe (deckofcardsapi.com)
      apiClient.ts          # fetch wrappers, success checks, retries
      FallbackShoe.ts       # Shoe that wraps ApiShoe, swaps to LocalShoe on failure
      createShoe.ts         # createShoe({ decks, mode, seed, onFallback })
    strategy/               # imports engine/
      types.ts              # ChartCode, StrategyTable, Decision, Deviation
      table.ts              # loadStrategyTable(json), applyOverrides(table, overrides)
      forRules.ts           # strategyTableFor(rules)  (S17 base + H17 overrides)
      decide.ts             # decide(hand, upcard, rules, options)
      deviations.ts         # loadDeviations(json), findDeviation(...), decideInsurance(...)
    counting/               # imports engine/
      types.ts              # CountingSystem, Counter
      systems.ts            # loadCountingSystem(json), HI_LO
      counter.ts            # tagOf, runningCountOf, trueCount, createCounter
      betRamp.ts            # betForTrueCount(ramp, tc)
    sim/                    # imports engine/, shoe/, strategy/, counting/
      types.ts              # SimConfig, SimArm, SimProgress, SimulationResult, messages
      autoplay.ts           # playRoundSync(state, shoe, policy) => RoundState (roundOver)
      stats.ts              # Welford accumulator, bucket accumulators
      runner.ts             # createRun(arm, seed) => { step(n), progress(), result() }
      sim.worker.ts         # message loop only; no logic
    data/                   # JSON copies from docs/blackjack/ (do not hand-edit)
      strategy/basic-multideck-s17-das.json
      strategy/h17-adjustments.json
      counting/hi-lo.json
    ui/                     # React. May import every folder above. Nothing imports ui/.
      App.tsx               # view switch (Play | Simulate | Settings), providers
      screens/              # PlayScreen.tsx, SimulateScreen.tsx, SettingsScreen.tsx
      components/           # table/, cards/, controls/, hud/, charts/, feedback/
        ui/                 # shadcn-generated components (shadcn CLI target)
        vendor/             # 21st.dev / React Bits components (each Atlas-approved)
      hooks/                # useRound, useShoe, useCount, useSettings, useBankroll,
                            # useSimulation, useHint, useUrlParams
      motion/               # motion tokens and presets (Lumen/Juniper specs)
      styles/globals.css    # @import "tailwindcss"; tokens; @theme mapping
    lib/
      utils.ts              # cn() (shadcn)
      storage.ts            # loadJson/saveJson with try/catch + validation
      format.ts             # formatUnits, formatPercent, formatCi
  tests/
    e2e/                    # Playwright specs (always run with ?shoe=local&seed=42)
  src/**/*.test.ts          # Vitest unit tests colocated with the module
```

`components.json` aliases: `components: "@/ui/components"`, `ui: "@/ui/components/ui"`,
`utils: "@/lib/utils"`, `lib: "@/lib"`, `hooks: "@/ui/hooks"`; `css: "src/ui/styles/globals.css"`.

No router library: `App.tsx` holds `view` in state (Play is the default). Deep links
are not a first-draft requirement.

## 3. Module boundaries and dependency direction

```
ui ──► sim ──► strategy ──► engine
 │      │  └──► counting ──► engine
 │      └────► shoe ───────► engine
 └──► (all of the above)
engine ──► nothing
```

| Module | Owner | May import | Must not |
|---|---|---|---|
| `engine/` | Kit (spec: Sully) | nothing | React, DOM, fetch, `Math.random`, other folders |
| `shoe/` | Kit | `engine/` | React; `Math.random` (LocalShoe takes a seed) |
| `strategy/` | Kit (data: Sully) | `engine/`, `data/` JSON | React, `shoe/` |
| `counting/` | Kit (data: Sully) | `engine/`, `data/` JSON | React, `shoe/` |
| `sim/` | Kit (stats spec: Sigma) | `engine/`, `shoe/` (LocalShoe only), `strategy/`, `counting/` | React, DOM, `ApiShoe`, `fetch` |
| `ui/` | Kit (look: Lumen, flow: Juniper) | everything | game rules logic of its own |
| `lib/` | Kit | nothing project-specific | — |

Enforce with an ESLint `no-restricted-imports` rule per folder (patterns `@/ui/*`,
`@/shoe/*`, etc.) so drift fails `npm run lint`.

Seeding outside engine/sim: the UI creates non-test seeds with
`crypto.getRandomValues(new Uint32Array(1))[0]`. `Math.random` is banned project-wide
(ESLint `no-restricted-properties`).

## 4. Data flow for one round (Play view)

The reducer is synchronous and pure. It never draws. When it needs cards it sets
`state.pendingDraw = { count, target }` and stops. The hook fulfils that request.

```
user clicks HIT
  └─ useRound.act("HIT")
       ├─ if !legalActions(state).includes("HIT") → ignore
       ├─ record hint accuracy: decide(...) vs "HIT"   (useHint / session stats)
       └─ dispatch({ type: "HIT" })
            reducer: pendingDraw = { count: 1, target: "player" }   // legalActions → []
  └─ useRound effect sees pendingDraw (and no draw in flight)
       ├─ cards = await shoe.draw(pendingDraw.count)      // ApiShoe or LocalShoe
       └─ dispatch({ type: "CARDS_DRAWN", cards })
            reducer: append card to active hand, bust/21 checks, maybe advance hand,
                     maybe enter dealerTurn and set pendingDraw for the dealer,
                     maybe settle → phase "roundOver", result = RoundResult
  └─ UI re-renders from state; Motion animates previous → new state
```

Rules for the async boundary:
- **One draw in flight.** `useRound` keeps `drawing` in a ref; the effect does nothing
  while a draw is pending. Buttons come from `legalActions`, which returns `[]` while
  `pendingDraw !== null`, so double-clicks are harmless.
- **Stale responses.** Each request carries the `roundNumber` and `pendingDraw` it was
  made for; if state moved on (e.g. reset), the result is discarded.
- **Failure.** `FallbackShoe` absorbs API failures (see section 6), so `draw()` only
  rejects on programmer error. If it does reject, `useRound` exposes `error` and keeps
  `pendingDraw` so a "Retry" button can re-run the effect.
- **Dealer turn** is the same loop: the reducer sets `pendingDraw {1, "dealer"}` while
  `dealerShouldHit`, the hook draws, repeat. The UI may add a delay between dealer cards
  for pacing (Juniper's timing); the reducer does not care.
- **Simulation** uses the identical reducer with `sim/autoplay.ts`: `while (pendingDraw)
  dispatch CARDS_DRAWN(shoe.drawSync(n))`, and a policy picks actions in `playerTurn` /
  `insurance`. No React, no timers.

Round lifecycle with hooks:
1. `betting`: `PLACE_BET` (amount ≤ bankroll). Settings changes apply here via `SET_RULES`.
2. `DEAL` → `dealing`, `pendingDraw {4, "initial"}` → order: player, dealer up, player, dealer hole.
3. `insurance` if up-card is Ace and `rules.insurance`; then peek. Peek is resolved inside
   the reducer (it knows the hole card); `dealer.peeked` records it for the UI.
4. Dealer blackjack → `roundOver` at once. Player blackjack → `roundOver` (paid 3:2).
5. `playerTurn` per hand (`activeHandIndex`), then `dealerTurn` if any hand is live.
6. `roundOver` with `result`. Bankroll/stats/count are committed by hooks here.
7. "Next hand": `useRound.next()` → if `needsReshuffle(shoe.remaining(), shoe.totalCards,
   rules.penetration)` → `await shoe.shuffle()` and `useCount.reset()` → dispatch `NEXT_ROUND`.

## 5. Counting in the UI

The count is **derived**, not tracked per event:
`displayRC = committedRC + runningCountOf(visibleCards(state), system)`.
`visibleCards` excludes the hole card until `dealer.holeRevealed`. At `roundOver` (the
hole card is always revealed) `useCount` commits the round's tags into `committedRC`.
`committedRC` resets to the system's initial value when `shoe.generation` changes
(any shuffle, including a fallback swap or an emergency mid-round reshuffle).
True count uses `shoe.remaining() / 52`, floored, per the card-counting skill.

## 6. Shoe selection and fallback

`createShoe({ decks, mode, seed, onFallback })` in `shoe/createShoe.ts`:

| URL params | Shoe |
|---|---|
| none / `?shoe=api` | `FallbackShoe(ApiShoe → LocalShoe(seed = crypto random))` |
| `?shoe=local` | `LocalShoe(seed = crypto random)` |
| `?shoe=local&seed=42` | `LocalShoe(seed = 42)`; no network calls at all (e2e mode) |

`useUrlParams` reads params once at startup. `seed` is parsed as an unsigned 32-bit int;
invalid → ignored. The current shoe source (`"api" | "local"`) is shown in the UI.

`ApiShoe` behaviour (follows the deck-of-cards-api skill):
- `ApiShoe.create(decks)`: read `bsl:v1:deck` (`{ deckId, decks }`); if present and
  `decks` matches, `GET /deck/{id}/` to validate, then `GET /deck/{id}/shuffle/` (we never
  resume a half-used shoe, so the count is always correct). Otherwise
  `GET /deck/new/shuffle/?deck_count=N`. Save the id.
- `draw(n)`: if `remaining < n`, reshuffle first (emergency mid-round reshuffle, increments
  `generation`). Check `success`; parse `remaining` defensively (`Number(...)`).
- Retries: max 1 per call (backoff 300 ms), 4 s timeout per request, ~5 s total before falling back (Ace ruling for US-10)
  (`AbortController`). 404 on deck → create a new deck once. Then throw `ShoeError`.
- `FallbackShoe` catches `ShoeError`, creates `LocalShoe({ decks, seed })`, calls
  `onFallback(reason)` once, and serves this and all future calls locally for the session
  (no flapping back to the API). Cards already on the table stay; `generation` increments.

Card images: API image URLs are used for both shoes, but `CardView` must render a
complete text/CSS face (rank + suit, accessible label) and only overlay the image when it
loads. E2E runs offline, so the game must be fully usable without images.

## 7. Simulation worker protocol

`ui/hooks/useSimulation.ts` owns one worker:
`new Worker(new URL("../../sim/sim.worker.ts", import.meta.url), { type: "module" })`.

UI → worker (`SimRequest`):
- `{ type: "run", runId, arms: SimArm[] }`: 1–4 arms, all with the same `seed`
  (common random numbers). Arms run one after another.
- `{ type: "cancel", runId }`

Worker → UI (`SimResponse`):
- `{ type: "progress", runId, progress: SimProgress }`: at most every 200 ms.
- `{ type: "result", runId, results: SimulationResult[] }`: once, at the end.
- `{ type: "cancelled", runId }`: after a cancel is honoured.
- `{ type: "error", runId, message }`: invalid config or thrown error.

Worker loop: `createRun(arm)` returns a stepper. The worker calls `step(2000)` (rounds),
then yields with `await new Promise(r => setTimeout(r, 0))` so `cancel` messages are
received, checks the cancel flag, posts progress if ≥ 200 ms since the last post, and
repeats. One run at a time: a new `run` while busy cancels the current one first.
Messages for a stale `runId` are ignored by the UI. If no `cancelled` arrives within
1 s of a cancel, the hook calls `worker.terminate()` and creates a new worker.

`sim/runner.ts` contains all logic and is unit-tested directly in Vitest without a worker.

Limits enforced in the UI and re-validated in the worker: `rounds` 1,000 – 10,000,000;
`decks` 1–8; `penetration` 0.5–0.95; ramp values ≥ 1.

## 8. App state and persistence

| State | Where | Persisted |
|---|---|---|
| Round (`RoundState`) | `useReducer(roundReducer)` in `useRound` | no |
| Settings (rules, aids, theme) | `SettingsContext` via `useSettings` | `bsl:v1:settings` |
| Bankroll (units) + session stats | `BankrollContext` via `useBankroll` | `bsl:v1:bankroll` |
| Deck id | inside `ApiShoe` | `bsl:v1:deck` |
| Committed running count | `useCount` state | no (shoe restarts on load) |
| Simulation config (last used) | `useSimulation` | `bsl:v1:sim` (nice to have) |
| Simulation results | `useSimulation` state | no |

`lib/storage.ts`:
```ts
export function loadJson<T>(key: string, isValid: (v: unknown) => v is T, fallback: T): T // try/catch around getItem + JSON.parse
export function saveJson(key: string, value: unknown): void  // try/catch around setItem; ignore quota/private mode errors
```
Writes happen in an effect when the value changes. Validation failures fall back to
defaults (and the bad key is overwritten on the next save). Keys are versioned (`v1`);
a breaking shape change bumps the version rather than migrating.

The bankroll lives in `RoundState.bankroll` during play (so the reducer can reject
unaffordable doubles/splits). `useBankroll` seeds the reducer from storage and writes
back at `roundOver`. Starting bankroll 1,000 units; "Reset bankroll" restores it.
Rule changes apply from the next `betting` phase; a change of `decks` creates a new shoe.
No global state library: React context + `useReducer` is enough (ADR 0004).

## 9. Dependencies (exact list; anything else needs an ADR or Atlas approval)

Install current versions within these ranges (checked 2026-12-01).

Runtime (`dependencies`):

| Package | Range | Why |
|---|---|---|
| `react`, `react-dom` | `^19.2` | UI library; required by 21st.dev / React Bits components |
| `motion` | `^14` | Animation (`motion/react`); settled stack |
| `clsx` | `^2.1` | Class composition for `cn()` (shadcn convention) |
| `tailwind-merge` | `^3` | Conflict-free class merging in `cn()` (shadcn convention) |
| `class-variance-authority` | `^0.7` | Variants in shadcn components |
| `radix-ui` | `^1` | Accessible primitives behind shadcn Dialog/Tooltip/Switch/Slider/Select/Tabs |
| `lucide-react` | latest | Icon set shadcn components expect; tree-shaken |

Dev (`devDependencies`):

| Package | Range | Why |
|---|---|---|
| `vite` | `^8` | Build tool and dev server |
| `@vitejs/plugin-react` | `^6` | React fast refresh / JSX for Vite 8 |
| `typescript` | `~6.0` | Type checking; pinned below 6.1 because `typescript-eslint` does not support TS 7 yet |
| `@types/react`, `@types/react-dom` | `^19` | React types |
| `@types/node` | `^22 \|\| ^24` | Types for `vite.config.ts`, `scripts/`, data-sync test |
| `tailwindcss`, `@tailwindcss/vite` | `^4` | Styling via the Vite plugin (no PostCSS config) |
| `tw-animate-css` | `^1` | CSS animations that shadcn components reference |
| `vitest` | `^5` | Unit tests, Vite-native |
| `jsdom` | latest | DOM environment for hook/component tests only (`// @vitest-environment jsdom`) |
| `@testing-library/react`, `@testing-library/dom` | `^16`, `^10` | Hook and component tests |
| `@playwright/test` | `^1.65` | End-to-end tests |
| `@axe-core/playwright` | `^4` | Automated accessibility checks in e2e |
| `eslint`, `@eslint/js`, `typescript-eslint`, `globals` | `^10`, `^10`, `^8`, latest | Linting incl. module-boundary rules |
| `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` | `^7`, latest | Hook rules, HMR safety |

Explicitly **not** added: chart libraries (hand-rolled SVG, ADR 0007), state libraries
(Zustand/Redux), routers, schema validators (zod), data-fetching libraries, `seedrandom`,
Prettier (optional later, not needed for the draft).

Scripts: `dev`, `build` (`tsc -b && vite build`), `preview`, `test` (`vitest run`),
`test:watch`, `test:e2e` (`playwright test`), `lint`, `typecheck` (`tsc -b --noEmit`),
`sync-data` (`node scripts/sync-data.mjs`).

## 10. Data files

Sully owns `docs/blackjack/*.json`. `npm run sync-data` copies them to `src/data/`
(same relative paths). A Vitest test (`src/data/data-sync.test.ts`) fails if a copy
differs from its source, so drift is caught in CI. Code imports JSON statically
(`resolveJsonModule`) and passes it through `loadStrategyTable` / `loadDeviations` /
`loadCountingSystem`, which validate shape (row lengths = 10, known codes) and throw on
bad data at startup and in tests. If Sully's files are not ready, Kit copies the
reference files from `.claude/skills/basic-strategy/reference/` and
`.claude/skills/card-counting/reference/` as placeholders.

## 11. Hosting notes (for Skye)

Static `dist/` from `npm run build`. Needs: SPA fallback redirect, `connect-src` and
`img-src` allowing `https://deckofcardsapi.com` if a CSP is set, `worker-src 'self'`.
No Netlify Functions, no proxy required (the API sends CORS headers). See ADR 0006.
