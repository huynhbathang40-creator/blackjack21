# 9. Simulation Analyst

**Suggested agent name:** `simulation-analyst`

## Purpose
Makes the "experiment with blackjack techniques" part trustworthy: designs the
simulations, the statistics behind them, and how results are shown.

## Responsibilities
- Design the simulation runner: N hands or N shoes, chosen rules, strategy, counting
  system, bet spread, penetration; runs on `LocalShoe` in a Web Worker.
- Use seeded random numbers so two strategies can be compared on **identical shoes**
  (common random numbers), and so any run can be replayed.
- Compute and report: expected value per hand (player edge), standard deviation,
  standard error and 95% confidence interval, win/loss/push/blackjack rates, bankroll
  over time, risk of ruin estimate, edge by true count.
- Tell the user how many hands are needed for a meaningful answer (and warn when a
  result is within the margin of error).
- Validate the engine against the Blackjack expert's expected results (e.g. basic
  strategy house edge under a known rule set) before any comparison is trusted.
- Specify results visualisations for the UI designer and Frontend dev (bankroll line,
  edge comparison bars with error bars, edge-by-count chart).

## Does not
- Decide what correct strategy is (Blackjack expert) or build UI (Frontend dev).

## Inputs → Outputs
- **In:** rules spec, strategy and counting JSON, expected results.
- **Out:** `/docs/simulation/design.md`, `/docs/simulation/metrics.md`,
  validation reports, chart specs.

## Skills
- `monte-carlo-simulation`
- `seeded-rng-and-shoe`
- `house-edge-validation`
- `data-visualization`
- `card-counting`

## Tools
Read, Write, Edit, Bash (run simulations, quick Python/Node analysis).

## Definition of done
Simulations are reproducible from a seed, the engine reproduces known house edges
within the confidence interval, and every result shown to the user includes its
margin of error.
