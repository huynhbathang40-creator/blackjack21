---
name: basic-strategy
description: Basic strategy for blackjack as loadable JSON data - hard totals, soft totals, pairs and late surrender, with the action-code schema and how the chart changes for H17, no-DAS and fewer decks. Use when producing, reviewing, implementing or explaining strategy hints, strategy tables, or the "correct play" for a hand.
---

# Basic strategy

The reference chart for the default rules (4–8 decks, dealer stands on soft 17,
double after split, late surrender, peek) is in
[reference/multideck-s17-das.json](reference/multideck-s17-das.json). Load it as data;
don't re-type it into code.

## Schema

```json
{
  "rules": { "decks": "4-8", "dealerHitsSoft17": false, "doubleAfterSplit": true, "surrender": "late" },
  "dealerUpcards": ["2","3","4","5","6","7","8","9","10","A"],
  "hard":  { "<total>":   ["<action per upcard>", "..."] },
  "soft":  { "A,<other>": ["..."] },
  "pairs": { "<rank>,<rank>": ["..."] },
  "surrender": { "<total or pair>": ["<'R' or '-' per upcard>"] }
}
```

Each array has 10 entries in `dealerUpcards` order.

| Code | Meaning |
|---|---|
| `H` | Hit |
| `S` | Stand |
| `D` | Double if allowed, otherwise hit |
| `Ds` | Double if allowed, otherwise stand |
| `P` | Split |
| `Ph` | Split if double-after-split is allowed, otherwise hit |
| `R` | Surrender if allowed (surrender table only); otherwise use the hard/pair table |

## Lookup order
1. Surrender table (first two cards only, if surrender allowed).
2. Pairs table (first two cards are a pair and splitting is allowed).
3. Soft table (hand is soft).
4. Hard table (totals ≤ 8 → `H`, ≥ 17 → `S`).
Then resolve `D`/`Ds`/`Ph` against what's actually allowed for that hand
(e.g. no doubling on 3+ cards).

## Rule adjustments (apply on top of the reference chart)

**Dealer hits soft 17 (H17):**
- Hard 11 vs A: `D` (instead of `H`).
- Soft A,8 vs 6: `Ds`. Soft A,7 vs 2: `Ds`.
- Surrender adds: 15 vs A, 17 vs A, 8,8 vs A.

**No double after split:** every `Ph` becomes `H`; additionally 4,4 vs 5–6 → `H`,
6,6 vs 2 → `H`, 2,2/3,3 vs 2–3 → `H`.

**Single and double deck** differ in several cells (e.g. more doubling); produce a
separate JSON file, cite the source, and don't adapt the multi-deck file by guesswork.

## Sanity checks for any chart
- Never split 5s or 10s; always split A,A and 8,8 (except surrender 8,8 vs A under H17).
- Never take insurance.
- Hard 17+ always stands; hard 8 or less always hits.
