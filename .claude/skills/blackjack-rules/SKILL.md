---
name: blackjack-rules
description: Precise blackjack rules for the Blackjack Strategy Lab - round sequence, hand values and soft totals, dealer rules (S17/H17, peek), player options (hit, stand, double, split, surrender, insurance), payouts, configurable rule variants and their typical values. Use when specifying, implementing, testing or explaining game logic or rule options.
---

# Blackjack rules

## Round sequence
1. Player places bet (units).
2. Deal: player, dealer up-card, player, dealer hole card (face down).
3. If dealer up-card is an Ace: offer insurance (side bet ≤ half the main bet, pays 2:1).
4. **Peek** (US rules): if up-card is A or ten-value, dealer checks for blackjack. If
   dealer has blackjack, the round ends: player blackjack pushes, everything else loses
   (except insurance). This project uses peek by default; no-peek (European "no hole
   card") is a rule option where doubles and splits can lose to a later dealer blackjack.
5. Player acts on each hand in turn until stand, bust, 21, double (one card) or surrender.
6. Dealer reveals hole card and draws per rule if any player hand is still live.
7. Settle.

## Hand values
- 2–10 face value; J/Q/K = 10; Ace = 1 or 11.
- **Soft** hand: contains an Ace counted as 11. Total > 21 converts it to hard.
- **Blackjack (natural):** Ace + ten-value as the first two cards of an *unsplit* hand.
  21 after a split is just 21, not blackjack.

## Player options

| Option | Rule | Notes |
|---|---|---|
| Hit | Take a card | |
| Stand | End hand | |
| Double | Double bet, take exactly one card | Usually any first two cards (`double: "any2"`), sometimes 9–11 only |
| Split | Pair → two hands, bet matched | Same rank; ten-values usually may split with each other (`splitTensByValue`) |
| Re-split | Split again | Typically up to 4 hands; aces often not re-splittable |
| Split aces | One card each, no further action | 21 on split aces is not blackjack |
| Double after split (DAS) | Allowed or not | |
| Late surrender | Forfeit half the bet after peek, first two cards only | |
| Insurance | Side bet vs. dealer Ace, pays 2:1 | Basic strategy: never take it |

## Payouts
- Win 1:1; blackjack 3:2 (or 6:5 in worse games); push returns bet; surrender returns
  half; insurance 2:1.
- Player blackjack vs. dealer blackjack: push.

## Dealer rules
- Hits until 17. **S17**: stands on soft 17. **H17**: hits soft 17 (worse for player).
- Dealer has no choices.

## Rules config (schema the spec and code share)

```json
{
  "decks": 6,
  "dealerHitsSoft17": false,
  "blackjackPayout": 1.5,
  "doubleAllowed": "any2",
  "doubleAfterSplit": true,
  "maxHands": 4,
  "resplitAces": false,
  "hitSplitAces": false,
  "surrender": "late",
  "insurance": true,
  "dealerPeek": true,
  "penetration": 0.75
}
```

`penetration` = fraction of the shoe dealt before reshuffle (cut card). Reshuffle
happens between rounds, never mid-round; if the shoe runs out mid-round, finish the
round from a fresh shoe and flag it.

## Glossary
Shoe (multi-deck holder) · up-card / hole card · natural (blackjack) · push (tie) ·
penetration (how deep the cut card is) · stiff (hard 12–16) · ten-value (10/J/Q/K).

## Deck of Cards API mapping
Use the card's `value` field: `"2"`…`"10"`, `"JACK"`, `"QUEEN"`, `"KING"`, `"ACE"`.
The ten's `code` is `0` (e.g. `"0H"`); never parse ranks from `code`.
