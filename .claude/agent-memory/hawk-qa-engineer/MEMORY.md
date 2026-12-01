# Hawk memory

## Project test layout (learned 2026-12-01)
- Scenario driver: `tests/fixtures/cards.ts` `Table` + `StackedShoe` (order P1, Dup, P2, Dhole, hits). Use it for engine scenarios.
- ESLint forbids `src/engine/**` (tests too) importing `src/shoe` or anything outside engine. Tests needing LocalShoe go in `src/sim/`.
- Runner internals (counter, round starts) can be observed with `vi.mock("../counting/counter")` wrapping createCounter + `vi.spyOn(LocalShoe.prototype, "markRoundStart")`; see `src/sim/shoe-lifecycle.test.ts`.
- Do not run `vitest --root /` (scans the whole FS and hangs). For probes use `npx tsx <scratch>.ts` from the repo.
- `scripts/validate-engine.ts` runs 1M rounds in about 3 s; use it for statistical sanity.
- Ace commits WIP while I work: re-check `git log` / diffs before reporting on code I read earlier.

## Recurring bug patterns
- Sim and UI duplicate "between rounds" logic (reshuffle, count reset, mid-round flag) and drift apart (BUG-001, BUG-002). Always compare `sim/runner.ts` with `ui/hooks/useRound.ts`.
- Rule options that exist in RulesConfig but are not in the draft can be silently inert (resplitAces, BUG-003).
- Docs (ADRs, skills) lag behind Ace's rulings (US-10 retry policy, BUG-004).

## Flaky / watch areas
- The engine EV runs slightly player-favourable vs the -0.355% target midpoint (-0.23% @1M, -0.275% @3M). Within CI, not significant. Re-check with 10M rounds if it persists.
- invariants test: a natural stays "playing" during the insurance phase (by design). Not a bug.

## Devices
- None specified by the user yet (knowledge/ folders empty). Spec viewport is 390x844 mobile.
