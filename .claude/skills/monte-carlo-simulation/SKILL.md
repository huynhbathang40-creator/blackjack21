---
name: monte-carlo-simulation
description: Monte Carlo simulation of blackjack strategies - run configuration, simulation loop, common random numbers for fair A/B comparisons, mean edge, standard deviation, standard error, 95% confidence intervals, sample-size planning, risk of ruin, edge by true count, and Web Worker execution with progress and cancel. Use when designing, running or interpreting strategy simulations or comparing techniques.
---

# Monte Carlo simulation

## Run configuration

```ts
interface SimConfig {
  rules: RulesConfig;            // see blackjack-rules
  strategy: string;              // e.g. "basic-multideck-s17-das"
  deviations?: string;           // e.g. "illustrious18"
  counting?: string;             // e.g. "hi-lo"
  betSpread?: Record<string, number>;   // true count → units
  hands: number;
  seed: number;
  bankroll?: number;             // units, for risk of ruin
}
```

## Loop
For each round: check cut card → bet from spread and current count → play round via
the engine reducer on a `LocalShoe` (sync) → record per-round net result (units),
initial bet, true count at bet time, outcome flags.

Accumulate with Welford's online algorithm (mean and variance without storing every
result). Keep histograms by true-count bucket.

## Metrics
- **EV per round** = mean net result; **edge** = total net / total initial bet.
- **SD** per round; **SE** = SD / sqrt(N); **95% CI** = mean ± 1.96 × SE.
- Win / loss / push / blackjack rates.
- **Edge by true count** (bucket by floor TC at bet time).
- **Risk of ruin** (with spread): simulate many bankroll paths, or use the
  approximation `RoR ≈ exp(-2 × EV × bankroll / Var)` for small edges; state which.
- Performance: hands/second; target ≥ 100k hands in < 30 s in the browser.

## Comparing two strategies
- Use the same seed (common random numbers) to cut noise.
- Report the **difference** with its own CI: run both arms on paired seeds, take
  per-shoe differences, compute mean and SE of the differences.
- Only call A "better" if the CI of the difference excludes 0. Otherwise: "no
  detectable difference at N hands; need roughly X hands".

Sample size for a target CI half-width `h` (units/hand): `N ≈ (1.96 × SD / h)²`.

## Validation first
Before trusting any comparison, run the `house-edge-validation` baseline and confirm
it passes. Record the result in `docs/simulation/validation/`.

## Output
`SimulationResult` with config (including seed), metrics, CI, per-TC table, and a
small bankroll path sample for charts.
