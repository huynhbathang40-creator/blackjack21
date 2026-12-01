# Blackjack rules spec (first draft)

Owner: Sully. Status: draft v1, 2026-12-01. The engine loads the rules config below. Strategy
and counting data are in `strategy/` and `counting/`. Test cases are in `edge-cases.md`.

## 1. Rules config

One JSON object. The engine, strategy lookup and simulator all read it. Its shape matches the
`blackjack-rules` skill.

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

| Field | Type / allowed values | Default | Settable in draft UI |
|---|---|---|---|
| `decks` | integer 1-8 | 6 | yes |
| `dealerHitsSoft17` | boolean (`false` = S17, `true` = H17) | false | yes |
| `blackjackPayout` | `1.5` (3:2) or `1.2` (6:5) | 1.5 | yes |
| `doubleAllowed` | `"any2"` \| `"9-11"` \| `"10-11"` | `"any2"` | no (fixed) |
| `doubleAfterSplit` | boolean | true | yes |
| `maxHands` | integer 1-4 (1 = no splitting) | 4 | no |
| `resplitAces` | boolean | false | no |
| `hitSplitAces` | boolean (false = one card per split ace) | false | no |
| `surrender` | `"none"` \| `"late"` | `"late"` | yes (on/off) |
| `insurance` | boolean (offered or not) | true | no |
| `dealerPeek` | boolean | true | no (no-peek is not built in the draft) |
| `penetration` | number 0.5-0.9: fraction of the shoe dealt before the reshuffle | 0.75 | no |

`splitTensByValue` is fixed to `true`: any two ten-value cards (10, J, Q, K) count as a pair.
Basic strategy never splits them, but a manual player may.

## 2. Card values and hand totals
- Use the Deck of Cards API `value` field and never `code` (the ten's code is `0`).
  `"2"`-`"10"` count face value. `JACK`/`QUEEN`/`KING` count 10. `ACE` counts 11, or 1 when 11 would bust.
- **Soft**: at least one ace is still counted as 11. Compute the total with every ace as 1,
  then add 10 once if the result is ≤ 21. At most one ace can ever count as 11.
- **Blackjack**: the first two cards of an *unsplit* hand are an ace plus a ten-value card.
  An ace and a ten after a split is 21, not blackjack.
- **Bust**: hard total > 21.

## 3. Round sequence
1. **Bet** (units). Bets change only between rounds.
2. **Deal** order: player, dealer up-card, player, dealer hole card.
3. **Insurance** (`insurance` true, up-card is an ace): the player may stake up to half the
   main bet. It pays 2:1 if the dealer has blackjack. Even money on a player blackjack is the
   same bet as full insurance (it pays 1:1 on the main bet). It is not offered as a separate
   button in the draft.
4. **Peek** (`dealerPeek` true, up-card is an ace or ten-value): if the dealer has blackjack,
   reveal it and settle at once. A player blackjack pushes. Every other hand loses its
   original bet only. Insurance is paid. Surrender is not available.
5. **Player blackjack** with no dealer blackjack: paid at once at `blackjackPayout`. The hand takes no action.
6. **Player actions**, hands in order from left to right:
   - **Hit**: take one card. Allowed on any live hand except split aces when `hitSplitAces` is false.
   - **Stand**.
   - **Double**: only on a hand's first two cards, if `doubleAllowed` permits the total.
     On a split hand it also needs `doubleAfterSplit`. Stake the original bet again and take
     exactly one card. The hand then ends.
   - **Split**: the first two cards have the same value. Needs fewer than `maxHands` hands.
     Aces split only once unless `resplitAces` is on. Each new hand gets a second card
     straight away and is then played as its own hand. Split aces get one card each and then
     stand when `hitSplitAces` is false. An ace and a ten on a split hand is 21, not blackjack.
   - **Surrender** (`surrender` = `"late"`): only as the first decision on the first two
     cards of an unsplit hand, and only after the peek. The player loses half the bet.
   - A hand that reaches **21 stands automatically**. A busted hand loses at once, and the
     dealer takes its bet even if the dealer busts later.
7. **Dealer play**, only if at least one hand is still live (not bust and not surrendered.
   A player blackjack does not count as live). The dealer reveals the hole card and draws
   until reaching hard 17 or more, or soft 18 or more. On soft 17 the dealer stands under S17
   and hits under H17. If no hand is live, the hole card is still revealed for display and for
   the count, but the dealer draws nothing.
8. **Settle**, then discard every card to the tray.

## 4. Settlement (net result in units per hand, with `b` = that hand's total stake after doubling)

| Outcome | Net |
|---|---|
| Player blackjack, dealer no blackjack | `+blackjackPayout × bet` (3:2 → +1.5, 6:5 → +1.2) |
| Player blackjack vs dealer blackjack | 0 (push) |
| Dealer blackjack, player no blackjack | −bet (doubles and splits cannot happen because of the peek) |
| Player higher than dealer, or dealer busts (player not bust) | +b |
| Equal totals (both 17-21, neither has blackjack) | 0 |
| Player lower than dealer, or player busts | −b |
| Surrender | −0.5 × bet |
| Insurance, dealer has blackjack | +2 × insurance stake |
| Insurance, dealer no blackjack | −insurance stake |

A 21 made from three or more cards, or a 21 after a split, loses to a dealer blackjack. The
peek settles that case before the player acts, so such a hand can never meet a dealer blackjack.

## 5. Shoe and reshuffle
- The shoe holds `decks × 52` cards. The cut card goes at `ceil(decks × 52 × penetration)`
  cards dealt (234 of 312 at the defaults).
- **Reshuffle between rounds only.** Before each deal, if cards dealt ≥ cut position, shuffle
  the whole shoe (tray included). Then reset the running count.
- **Shoe runs out mid-round** (possible only with deep penetration and many split hands):
  take the discard tray (rounds already finished, not the cards on the table now), shuffle it
  into a fresh shoe and finish the round. Set `round.midRoundReshuffle = true`. Reset the
  running count to the sum of the tags of the cards still on the table. Reshuffle the whole
  shoe again before the next round. `LocalShoe` must do exactly this. `ApiShoe` cannot leave
  out the table cards, so for the draft it may call a full `/shuffle/` and set the same flag.
  The new shoe then briefly holds duplicates of the cards on the table, which is acceptable
  for interactive play. The simulator records flagged rounds and can exclude them.

## 6. Not in the draft
No-peek (ENHC), early surrender, re-split aces, hit split aces, side bets, multiple
player seats, and charts for 1-2 decks (the multi-deck chart is used for every deck count;
see the open questions in `expected-results.md`).
