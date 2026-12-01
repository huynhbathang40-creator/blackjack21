---
name: data-visualization
description: Chart design for blackjack simulation results on a glass UI - which chart for which question (bankroll paths, edge comparison with error bars, edge by true count, outcome rates), always showing uncertainty, colour and contrast on glass in light and dark, and choosing a lightweight React chart library. Use when specifying or reviewing charts, results screens or any data display.
---

# Data visualisation for simulation results

## Chart per question

| Question | Chart |
|---|---|
| Which strategy has the better edge? | Horizontal bars of edge % with 95% CI error bars, zero line marked |
| How does the bankroll evolve? | Line chart of a few sample paths (thin, translucent) plus the mean path (bold) |
| Where does counting earn its edge? | Bar or line of edge % by true count, with CI, plus a faint histogram of how often each TC occurs |
| How often do I win/lose/push? | Single stacked bar per strategy (100%) |
| How likely am I to go broke? | One big number (risk of ruin %) with its assumptions underneath |

## Rules
- **Always show uncertainty** (error bars or bands) and the number of hands.
- Label the units: "% of initial bet" or "units".
- Plain-language caption under each chart: "Hi-Lo with a 1–8 spread: +0.9% ± 0.2%
  over 1,000,000 hands."
- Zero line visible on edge charts; negative = house advantage.
- Colours from tokens: strategy A `--accent`, strategy B a second distinct hue; win/loss
  colours only for outcomes. Test contrast against the glass panel in light and dark.
- Direct labels over legends when there are ≤ 3 series.
- Tooltips show exact values; tables available as an accessible alternative.

## Library
Pick one lightweight, React-friendly library that supports error bars and theming
(e.g. Recharts or visx). Atlas approves the choice via an ADR. Render inside a
`glass-thick` panel for readability.
