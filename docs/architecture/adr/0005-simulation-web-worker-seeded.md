# 0005. Simulation in a Web Worker with a seeded LocalShoe

Status: Accepted
Date: 2026-12-01
Deciders: Atlas (consulted: Sigma)

## Context
Target ≥ 100k rounds in < 30 s without freezing the UI; results must be reproducible and
strategy comparisons fair.

## Decision
`sim/runner.ts` (pure, stepper API) drives the engine reducer with `LocalShoe.drawSync`,
strategy and counting modules. `sim/sim.worker.ts` only handles messages: `run` (1–4 arms,
same seed = common random numbers), `cancel`; replies `progress` (≤ every 200 ms),
`result`, `cancelled`, `error`. Work is chunked (2,000 rounds) with a `setTimeout(0)` yield
so cancel is honoured; the UI terminates the worker if cancel is not acknowledged in 1 s.
Statistics use Welford accumulators; RoR from consecutive bankroll-path segments.

## Alternatives considered
- Main-thread loop with `requestIdleCallback`: janky and slower.
- Multiple workers in parallel: more speed, more complexity; not needed for the draft.
- Paired per-shoe difference SE: more precise, deferred; draft uses a conservative SE.

## Consequences
Every result carries its config and seed and can be replayed. Runner is unit-tested
without a worker. Parallel workers or paired SE can be added later behind the same protocol.
