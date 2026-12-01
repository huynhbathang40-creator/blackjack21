# Edge-case coverage (core unit tests)

Owner: Hawk · Date: 2026-12-01 · Source: [docs/blackjack/edge-cases.md](../blackjack/edge-cases.md) (68 cases)
Scope: core only (`src/engine`, `src/shoe`, `src/strategy`, `src/counting`, `src/sim`). UI and e2e coverage is separate.
`legalActions()` is treated as the source of truth for "button shown / not shown" (interfaces §5: the UI renders buttons only from it).

## Summary

| | Covered | Partial | Missing |
|---|---|---|---|
| Before this review (Kit's 254 tests) | 60 | 8 (2, 19, 47, 49, 58, 59, 60, 68) | 0 |
| After this review (312 tests + 1 tracked expected-fail) | 66 | 2 (49, 68) | 0 |

Still PARTIAL, both need a UI/e2e test: **49** (show the result with 2 decimals) and **68** (a `decks` change forces a new shoe, implemented in `src/ui/game/ShoeManager.ts`).
Case **60** passes at core level, but the UI deal path does not do the full reshuffle afterwards (BUG-001).

On top of the per-case tests, `src/sim/engine-invariants.test.ts` plays 16,500 seeded random legal rounds across 11 rule variants. It checks money, status, peek and dealer invariants after every event and deep-freezes the state to prove the reducer never mutates its input. That covers many cases below as a cross-check.

File keys: **H** `src/engine/hand.test.ts` · **R** `src/engine/reducer.test.ts` · **RU** `src/engine/rules.test.ts` ·
**Q** `src/engine/edge-cases-qa.test.ts` (new) · **D** `src/strategy/decide.test.ts` · **C** `src/counting/counter.test.ts` ·
**T** `src/counting/trueCount-qa.test.ts` (new) · **LS** `src/shoe/LocalShoe.test.ts` · **SR** `src/sim/runner.test.ts` ·
**L** `src/sim/shoe-lifecycle.test.ts` (new) · **I** `src/sim/engine-invariants.test.ts` (new)

## Mapping

| # | Case | Tests | Status |
|---|---|---|---|
| 1 | A,6 soft 17; +9 → hard 16 | H "hand values" table; R "A,6 + 9 is hard 16 and still playing (1)" | COVERED |
| 2 | A,A…A,A,A,A,7 soft 21 auto-stands; +T hard 21 | H table rows; **Q** "A,A,A,A,7 is soft 21 and stands automatically…" | COVERED (was PARTIAL: auto-stand not exercised) |
| 3 | A,5,A,4 soft 21; +K hard 21; +2 bust | H table rows | COVERED |
| 4 | A,9 + A soft 21, stands, pays 1:1 | H; R "A,9 + A is soft 21: stands automatically and pays 1:1 (4)" | COVERED |
| 5 | Q,K 20; J,A blackjack; `0H` = 10 | H "counts code 0H…", "J,A is blackjack" | COVERED |
| 6 | 5,6,K hard 21 pays 1:1 | H; R "5,6,K is a hard 21 paying 1:1 (6)" | COVERED |
| 7 | T,6,T busts, loses even if dealer busts | R "T,6,T busts and loses at once…"; R "35: a busted split hand loses…" | COVERED |
| 8 | A,K vs 9 → +1.5 at once, no actions | R "8: A,K vs 9 pays +1.5 at once with no actions" | COVERED |
| 9 | A,K vs A(K), declined → push | R "9: …" | COVERED |
| 10 | A,K vs K(A) → push, no insurance prompt | R "10: …" | COVERED |
| 11 | T,9 vs A(T) declined → −1, no action | R "11: …" | COVERED |
| 12 | 6,5 vs T(A) → −1, no double | R "12: 6,5 vs T (hole A)" | COVERED |
| 13 | 8,8 vs A(Q) → −1, no split | R "13: …" | COVERED |
| 14 | T,6 vs T(A) → −1, no surrender | R "14: …" | COVERED |
| 15 | T,6 vs T(7) → surrender offered → −0.5 | R "15: …"; **Q** "ten up, no blackjack: the dealer peeks but the hole stays hidden…" | COVERED |
| 16 | 9 up / 5 up → no peek, no insurance | R "16: dealer %s up → no peek and no insurance" | COVERED |
| 17 | Insurance 1 on bet 2, dealer BJ → net 0 | R "17: …" | COVERED |
| 18 | Hole 7 → insurance −1, play on, +1 net | R "18: …"; **Q** "insurance taken, dealer has no blackjack, main hand loses…" | COVERED |
| 19 | Stake > half the bet rejected | R "19: …" (affordability only); **Q** "the stake is always exactly half the main bet…", "affordable at exactly bet / 2" | COVERED (was PARTIAL: stake size not asserted) |
| 20 | Even money +1 either way | R "20: even money on A,K vs A (hole %s) pays +1 either way" | COVERED |
| 21 | Hint vs ace: decline insurance | D "21: basic strategy always declines insurance" | COVERED (UI hint display: e2e) |
| 22 | 6,5 vs 6 double, one card, ±2/0 | R "22: 6,5 vs 6 doubles for one card (%s)" | COVERED |
| 23 | 3-card 11: no Double; hint D → Hit | R "23: no double on a three-card 11"; D "23: …" | COVERED |
| 24 | A,7 vs 3 Ds → Double; A,2,5 → Stand | D "24: …" | COVERED |
| 25 | A,2 vs 5 Double; A,2,2 → Hit | D "25: …" | COVERED |
| 26 | Double then bust → −2 at once | R "26: …"; **Q** "47: doubled hand that busts → dealer draws nothing" | COVERED |
| 27 | Split 8s, second card each, left to right | R "27: …" | COVERED |
| 28 | Split aces one card each, no actions | R "28-29: …"; **Q** "split aces get exactly one card each even on a low soft total…" | COVERED |
| 29 | Split-ace 21s pay +1 each (+2 not +3) | R "28-29: …"; H "A,K after a split is 21, not blackjack" | COVERED |
| 30 | Split ace + A: no RSA, soft 12 stands | R "30: …" | COVERED |
| 31 | 21 after split 1:1; pushes dealer 3-card 21 | R "31: …"; **Q** "split K,Q and draw an ace: 21 pays 1:1…", "split-ace 21 pushes against a dealer three-card 21" | COVERED |
| 32 | Re-split to 4 hands; 4th pair not splittable; hint hard 16 | R "32: …"; D "32: …" | COVERED |
| 33 | DAS on/off after splitting 9s | R "33: …"; D "33: …" | COVERED |
| 34 | K,Q pair: hint Stand, manual split allowed | H isPair table; R "34: …"; D "34: K,Q → Stand" | COVERED |
| 35 | Busted split hand loses; dealer still draws | R "35: …" | COVERED |
| 36 | No surrender after split | R "36: …"; **Q** "the reducer rejects SURRENDER on a split hand" | COVERED |
| 37 | T,6 vs 9 → Surrender −0.5 | R "37: …"; D "37: …"; **Q** "surrender returns half the bet: −5 on a 10-unit bet (US-03)" | COVERED |
| 38 | T,5 vs T → R; vs 9 → H | D "38: …" (2 rows) | COVERED |
| 39 | 8,8 vs T (S17) → Split not surrender | D "39: …" | COVERED |
| 40 | Surrender gone after a hit | R "40: …"; D "40: …"; **Q** "the reducer rejects SURRENDER after a hit…" | COVERED |
| 41 | Surrender off → Hit | R "41: …"; D "41: …" (2 rows); D "US-05: with surrender off a hint never says Surrender" | COVERED |
| 42 | A,5 vs T never surrender | D "42: …" | COVERED |
| 43 | S17 stands on A,6 | R "dealer %j: S17 hits=…"; R "H17: dealer A,6 draws in play; S17 stands" | COVERED |
| 44 | H17 hits A,6; A,6,5 hits; A,6,4 stands | R dealer table; R "H17: …" | COVERED |
| 45 | A,7 stands both; T,6,A hard 17 stands | R dealer table | COVERED |
| 46 | A,A,4 hits; A,A,4,A S17 stands / H17 hits | R dealer table | COVERED |
| 47 | All hands bust/surrender → reveal, no draw | R "T,6,T busts…(7, 47)", "37: …"; **Q** "47: every split hand busts…", "47: doubled hand that busts…" | COVERED (was PARTIAL: multi-hand all-bust untested) |
| 48 | Player BJ only → paid, reveal, no draw | R "8: …" (dealer 2 cards, revealed) | COVERED |
| 49 | 6:5 bet 5 → +6; bet 1 → +1.2, display 2 decimals | R "49: …" | PARTIAL: payout covered; 2-decimal display is UI (`src/lib/format.ts`), needs a UI/e2e test |
| 50 | 6:5 BJ vs dealer BJ → push | R "50: …" | COVERED |
| 51 | 12v4 S, 12v3 H, 11vA H/D(H17) | D "51: …" (4 rows) | COVERED |
| 52 | A,8 v 6 S / Ds(H17) | D "52: …" (2 rows) | COVERED |
| 53 | H17+surrender 15vA, 17vA, 8,8vA → R; off → H,S,P | D "53: …" (6 rows); D "H17 changes exactly the six documented cells" | COVERED |
| 54 | 6,6v2 / 4,4v5 DAS vs no DAS | D "54: …" (4 rows) | COVERED |
| 55 | A,A with 4 hands → soft 12 → H | D "55: …" | COVERED |
| 56 | 9,9v7 S, 9,9vA S, 5,5v9 D, 5,5vT H | D "56: …" (4 rows) | COVERED |
| 57 | Every row 10 entries, valid codes | D "%s: every row has 10 valid codes", "loadStrategyTable throws…" | COVERED |
| 58 | Cut at 234; round from 233 plays past 234 | RU "6 decks at 0.75 cuts at 234 cards dealt"; **L** "58: a round that starts with 233 dealt plays to the end past 234 without a reshuffle" | COVERED (was PARTIAL: only the arithmetic) |
| 59 | Round at exactly 234 → reshuffle first, RC 0 | RU (needsReshuffle at 234); **L** "59: the runner reshuffles before any round that would start at or past the cut card, and resets the count to 0" | COVERED (was PARTIAL: count reset untested) |
| 60 | Mid-round run-out: completes, flag, no duplicate, full shuffle next | LS "60: …"; SR "1 deck at 0.95 penetration survives…"; **L** "1 deck, 0.9 penetration, split-heavy play…", "the runner records mid-round reshuffles and fully reshuffles before the next round" | COVERED at core (was PARTIAL). **UI fails the "full shuffle next round" part: BUG-001** |
| 61 | Full shoe RC 0; 2,6,K,A,7 RC 0; TC 6/3 = 2 | C "a full 6-deck shoe…", "2,6,K,A,7 → RC 0", TC table | COVERED |
| 62 | TC floor −0.33 → −1; 1.0 → 1 unit; 2.2 → 2 units | C TC table, "62: RC +5 / 5 decks…"; **T** floor rows | COVERED |
| 63 | Bet ramp 1/2/4/6/8 | C "TC %d → %d units", ramp loader | COVERED |
| 64 | Hole excluded until reveal; always revealed | R "visibleCards excludes the hole card…"; SR "counts every card once…" (3 rows); **L** "%s: hole counted once, only after it is revealed" (6 rows: player BJ, surrender, insurance ±BJ, split, dealer draws) | COVERED |
| 65 | 10 cards left → divisor clamped 0.5 | C "65: …"; **T** negative and halfDeck clamp rows | COVERED |
| 66 | Bet change rejected mid-round | R "rejects bet and rule changes mid-round (edge cases 66, 68)" | COVERED |
| 67 | decks 0/9, payout 1.3 rejected | RU "rejects %j (edge case 67)" | COVERED |
| 68 | Rule change applies next round; decks change → new shoe | R "rejects bet and rule changes mid-round"; **Q** "a round dealt under S17 plays S17 even if H17 is requested mid-round; H17 applies next round" | PARTIAL: core half covered. The "decks → new shoe" half lives in `ShoeManager.reshuffle` / `useRound` and needs a UI/e2e test |

## Spot checks (task 3), read in code and pinned by tests

| Area | Verdict | Evidence |
|---|---|---|
| Soft hands, several aces | Correct: aces counted as 1, +10 once if ≤ 21 | `engine/hand.ts`; H table; I (bust iff total > 21) |
| Split aces one card | Correct when `hitSplitAces` is false | R 28-30; Q split-aces tests; I (split-ace hands always 2 cards) |
| 21 after split pays 1:1 | Correct (`isBlackjack(cards, fromSplit)`) | R 31; Q split K,Q + A; I (no `blackjack` status on split hands) |
| Peek with A or ten up | Correct; insurance first on A, then peek | R 9-16; Q peek tests; I (in playerTurn the dealer has peeked and has no BJ) |
| Surrender only as first decision | Correct (2 cards, 1 unsplit hand; allowed after declining insurance) | R 36, 40; Q surrender block |
| Double/split affordability | Correct, including the exact-bankroll boundary and re-split | R "double and split need the units"; Q affordability block; I (bankroll never negative) |
| 6:5 payout | Correct | R 49-50; I (blackjack net = bet × payout under the 6:5 variant) |
| H17 soft 17 | Correct | R dealer table; Q rule-change test; I (dealer ends on a standing total under H17) |
| Insurance settlement | Correct: +2× or −stake; bankroll returns 3× stake on a win | R 17-20; Q insurance block; I (insurance net matches dealer BJ) |
| Hi-Lo hole card on reveal only | Correct in `playRoundSync` | SR + L 64 |
| TC floor and clamp | Correct (floor toward −∞, 0.5-deck minimum, finite at 0 cards) | C + T |
| Engine statistics | `scripts/validate-engine.ts`: PASS at 1M (seed 20261201: −0.230%, CI −0.453..−0.007) and 3M (seed 7: −0.275%, CI −0.404..−0.146); BJ 4.74-4.75% | Not a unit test. See open question in the QA report |
