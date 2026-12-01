# Expected results for validation (first draft)

Every number is tagged **[R]** (reference: a published figure, with its source) or **[D]**
(derived: the calculation is shown). Reference figures come from the Wizard of Odds
house-edge calculator and its "rule variations" tables, Griffin's *The Theory of Blackjack*,
and Schlesinger's *Blackjack Attack*, all checked from knowledge. The network was blocked on
2026-12-01. Published sources differ by a few hundredths of a percent, so every target below
is a range.

Default rules: 6 decks, S17, double on any two cards, DAS, 4 hands max, no re-split aces,
split aces get one card, 3:2, late surrender, peek. Strategy:
`strategy/basic-multideck-s17-das.json`. Flat bet of 1 unit.

## 1. Player EV (house edge) with basic strategy

| Rule set | House edge target | Tag | How it is derived |
|---|---|---|---|
| Baseline: defaults with **no** surrender | 0.40 to 0.45% | R | Wizard of Odds calculator, 6D S17 DAS no RSA |
| **Defaults (late surrender on)** | **0.32 to 0.39%** | D | baseline minus 0.06 to 0.08% for late surrender under S17 [R] |
| Defaults + H17 | 0.51 to 0.58% | D | baseline + 0.20 to 0.22% (H17) [R] − 0.09% (late surrender under H17) [R] |
| Defaults + 6:5 | 1.68 to 1.84% | D | defaults + 1.36 to 1.45% (6:5) [R] |
| Defaults, no DAS | 0.46 to 0.53% | D | defaults + 0.14% [R] |
| Defaults, 8 decks | 0.34 to 0.41% | D | defaults + 0.02% [R] |
| Defaults, 2 decks / 1 deck | about 0.13 to 0.20% / about −0.16 to −0.09% (player edge) | D | defaults − 0.19% / − 0.48% [R, approximate]. Wide range: the draft plays the multi-deck chart, which is slightly wrong for 1-2 decks and costs a few hundredths of a percent |

The house edge is the player's net loss per **initial** bet per round (doubles and splits add
money to the round but do not change the denominator).

**Pass rule:** run ≥ 1,000,000 rounds on `LocalShoe` with the defaults. Pass if the 95%
confidence interval for player EV overlaps **−0.39% to −0.32%**. If it misses, check
settlement first (3:2, surrender = −0.5, a 21 after a split is not blackjack), then soft
totals, then the split and double rules, then dealer S17. Rule *differences* (S17 vs H17)
must be compared with common random numbers (the same seeds), or with at least 1,000,000
rounds per arm.

## 2. Frequencies

| Measure | Target | Tolerance | Tag | Derivation or source |
|---|---|---|---|---|
| Player blackjack, 6 decks (fresh shoe) | 4.749% | 4.6 to 4.9% | D | 2 × (24/312) × (96/311) = 0.047489 |
| Player and dealer both blackjack | 0.217% | 0.18 to 0.25% | D | 0.047489 × 2 × (23/310) × (95/309) = 0.002167 |
| Player blackjack paid at 3:2 | 4.53% | 4.4 to 4.7% | D | 0.047489 − 0.002167 |
| Player blackjack, 1 / 2 / 8 decks | 4.83 / 4.78 / 4.75% | ±0.15 pp | D | same formula with 4d aces and 16d tens |
| Dealer blackjack given ace up (before player cards are known) | 30.9% | 30.3 to 31.5% | D | 96/311 |
| Dealer blackjack given ten-value up | 7.7% | 7.4 to 8.0% | D | 24/311 |
| Rounds won / pushed / lost (sign of net result; surrender counts as a loss) | 42 to 43% / 8 to 9% / 48 to 49% | as stated | R | Wizard of Odds, blackjack outcome probabilities (6D basic strategy) |
| Rounds surrendered | about 4.5% | 4.0 to 5.0% | D | infinite-deck estimate: P(two-card hard 16, not 8,8) = 0.0592 × P(up 9, 10 or A, no dealer BJ) + P(two-card hard 15) = 0.0710 × P(up 10, no BJ) ≈ 0.0046 + 0.0168 + 0.0032 + 0.0202 |
| SD per round (initial-bet units) | 1.15 | 1.12 to 1.17 | R | Wizard of Odds / Schlesinger: variance about 1.3 (1.15² = 1.32); late surrender lowers it slightly |

**Dealer final bust rate by up-card**, S17 [R], after the peek. Measure it on the dealer
hand **played out every round**. The engine skips dealer play when no player hand is live,
so the simulator needs a validation flag that plays the dealer out anyway.

| Up-card | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | A |
|---|---|---|---|---|---|---|---|---|---|---|
| Bust % | 35 | 37 | 40 | 42 | 42 | 26 | 24 | 23 | 21 | 12 (17 if dealer BJs stay in the denominator) |

Tolerance ±2 pp per up-card (sources differ by 1-2 points). Overall 28 to 29% [R].
Under H17 expect higher bust rates against 7 and A. No cell-level target exists, so check
the direction only.

## 3. Insurance (derived, 6 decks, ace up)
Insurance EV per unit insured = 2p − (1 − p) = 3p − 1, where p = P(hole card is a ten).

| Player's cards | p | EV per unit insured |
|---|---|---|
| Unknown | 96/311 = 0.3087 | −7.40% |
| Two non-tens | 96/309 = 0.3107 | −6.80% |
| Blackjack (even money) | 95/309 = 0.3074 | −7.77% |
| 10,10 | 94/309 = 0.3042 | −8.74% |

Insurance breaks even when p = 1/3. That is why it becomes a positive bet at Hi-Lo TC ≥ +3 [R].

## 4. Sampling error [D]
SE of mean EV ≈ 1.15 / √N per round. The 95% half-width is 1.96 × SE.

| Rounds | SE | 95% half-width |
|---|---|---|
| 100,000 | 0.36% | ±0.71% |
| 1,000,000 | 0.115% | ±0.23% |
| 10,000,000 | 0.036% | ±0.07% |

## 5. Counting sanity checks (Hi-Lo)
- RC returns to exactly 0 after all 312 cards (a test with the shoe dealt to the end). [D: tags sum to 20 × (+1) + 12 × 0 + 20 × (−1) = 0 per deck]
- A full shoe holds 24 aces + 96 ten-value cards = 120 cards tagged −1, and 120 cards tagged +1.
- With the 1-8 spread, the average bet is > 1 and the EV per *unit wagered* should be clearly
  better than flat betting. No reference target is set for this draft (see the open
  question in the report); Sigma establishes the baseline.
