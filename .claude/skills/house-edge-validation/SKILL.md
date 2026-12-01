---
name: house-edge-validation
description: Reference blackjack numbers for validating the game engine and simulations - approximate house edge by rule set, the effect of each rule change, blackjack and outcome frequencies, dealer bust rates by upcard, per-hand standard deviation, and how many hands a validation run needs. Use when checking whether engine or simulation results are plausible, writing expected results, or setting pass/fail criteria.
---

# House-edge validation

All figures are **approximate reference values** from published blackjack analysis
(e.g. Wizard of Odds house-edge calculator). Treat them as targets with tolerance,
cite the exact source in `docs/blackjack/expected-results.md`, and prefer a ±range.

## Baseline
6 decks, S17, double any two, DAS, no surrender, no re-split aces, peek, 3:2,
perfect basic strategy: **house edge ≈ 0.40–0.45%** (player EV ≈ −0.4% per initial bet).

## Rule effects (add to the baseline; negative = better for player)

| Rule change | Effect on house edge |
|---|---|
| Dealer hits soft 17 (H17) | +0.20 to +0.22% |
| Blackjack pays 6:5 instead of 3:2 | +1.36 to +1.45% |
| Late surrender allowed | −0.06 to −0.08% (S17); about −0.09% (H17) |
| No double after split | +0.14% |
| Double on 9–11 only | +0.08 to +0.10% |
| Re-split aces allowed | −0.06 to −0.08% |
| 8 decks instead of 6 | +0.02% |
| 2 decks instead of 6 | −0.19% approx |
| 1 deck instead of 6 | −0.48% approx |

## Frequencies (6 decks, basic strategy)

| Measure | Approx. value |
|---|---|
| Player blackjack | 4.75% of hands |
| Player win / push / loss | ≈ 42–43% / 8–9% / 48–49% |
| Dealer busts (overall) | ≈ 28–29% |
| SD per hand (initial-bet units) | ≈ 1.15 |

Dealer final bust rate by upcard (S17, approx.): 2: 35% · 3: 37% · 4: 40% · 5: 42% ·
6: 42% · 7: 26% · 8: 24% · 9: 23% · 10: 21% · A: 12% after peek (≈ 17% if dealer
blackjacks are included in the denominator). Sources differ by a point or two.

## Sample size

Standard error of the mean result ≈ `1.15 / sqrt(N)` units per hand.

| Hands N | SE | 95% CI half-width |
|---|---|---|
| 100,000 | 0.36% | ±0.71% |
| 1,000,000 | 0.115% | ±0.23% |
| 10,000,000 | 0.036% | ±0.07% |

So distinguishing S17 from H17 (≈0.2%) needs ≥ 1 million hands per arm, or far
fewer with common random numbers (same seeds for both strategies).

## Pass/fail rule for an engine validation run
1. Run ≥ 1,000,000 hands of the baseline rules with basic strategy on `LocalShoe`.
2. **Pass** if the 95% CI of player EV overlaps −0.40% to −0.45%, and blackjack
   frequency is within 4.6–4.9%.
3. If it fails: check payouts, soft totals, split/double rules and dealer S17 logic
   first, these cause most errors.
