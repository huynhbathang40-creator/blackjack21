# 0007. Hand-rolled SVG charts instead of a chart library

Status: Accepted
Date: 2026-12-01
Deciders: Atlas (consulted: Sigma, Lumen)

## Context
Results need four simple charts: edge bars with 95% CI error bars, bankroll paths (thin
lines + bold mean), edge by true count with CI and a frequency histogram, and 100% stacked
outcome bars. They must use glass tokens, work in light/dark and be accessible.

## Decision
Build small SVG components in `src/ui/components/charts/` (`linearScale`, `niceTicks`,
`Axis`, `EdgeBarChart`, `PathChart`, `TrueCountChart`, `OutcomeBar`), each with
`role="img"`, an `aria-label` caption and a "Show table" data alternative. No chart dependency.

## Alternatives considered
- Recharts 3: has ErrorBar, but pulls in Redux Toolkit, immer, reselect and d3 subsets for
  four static charts; theming on glass is fiddly.
- visx: lighter, still several packages and lower-level than we need.
- Chart.js: canvas, weaker accessibility and token theming.

## Consequences
~300 lines of chart code we own and test. No zoom/brush/tooltips beyond focusable points.
If requirements grow (interactive exploration), supersede with a library ADR.
