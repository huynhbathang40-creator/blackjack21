---
name: card-counting
description: Card-counting systems for blackjack experiments - tag values for Hi-Lo, KO, Hi-Opt I, Omega II and Zen as JSON, running count, true count from the Deck of Cards API's remaining field, bet spreads, and Hi-Lo index plays (Illustrious 18, Fab 4). Use when specifying, implementing, simulating or explaining card counting, true count, bet ramps or count-based deviations.
---

# Card counting

Data files (load them, don't re-type them):
- [reference/systems.json](reference/systems.json): tag values per system
- [reference/hi-lo-deviations.json](reference/hi-lo-deviations.json): Illustrious 18 and Fab 4

## Counting mechanics
- **Running count (RC):** sum of tags of every card *seen* since the last shuffle.
  The dealer's hole card counts only once revealed. Reset to the system's initial
  running count on every shuffle (0 for balanced systems).
- **Decks remaining:** `remaining / 52` (from the Deck of Cards API `remaining`
  field, or the local shoe). Real players estimate to the nearest half deck; the
  simulator can use the exact value, with an option to round to 0.5 to mimic humans.
- **True count (TC)** (balanced systems only): `RC / decksRemaining`. Use floor
  (truncate toward negative infinity) when comparing to an index, and keep the
  choice configurable.
- **Unbalanced systems (KO):** no true-count conversion; compare RC to a key count.
  Initial RC for KO = `4 - 4 × decks` (so it ends at +4 after a full shoe).

## Ace side count
Hi-Opt I and Omega II tag the Ace 0; serious players keep a separate Ace count to
adjust betting. Implement as an optional side counter.

## Bet spread (example, 6 decks, Hi-Lo)

| True count | ≤ 1 | 2 | 3 | 4 | ≥ 5 |
|---|---|---|---|---|---|
| Bet (units) | 1 | 2 | 4 | 6 | 8 |

Make the ramp configurable. Bets change only between rounds.

## Index plays
An index play deviates from basic strategy when the TC is at or beyond the index:
"16 vs 10: stand at TC ≥ 0" means hit below 0, stand at 0 or above. Insurance is
taken at TC ≥ +3 under Hi-Lo.

## Rules of thumb for validation
- Over a full shoe, a balanced system's RC returns to 0.
- Each +1 TC shifts player edge by roughly +0.5% (Hi-Lo, multi-deck).
- Counting with a flat bet gives only a small gain; most of the edge comes from the
  bet spread.
