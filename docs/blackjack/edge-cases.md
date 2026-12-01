# Edge cases for QA (first draft)

Each case gives the setup, then the expected result. Unless stated otherwise: default rules
(6D, S17, DAS, 3:2, late surrender, peek, max 4 hands, no RSA, one card per split ace),
1-unit bet. Cards: `T` = any ten-value, `A` = ace. "P: A,6 / D: 5 (hole 7)" means player
A,6 and dealer up 5, hole 7. Forced shoes (`?cards=` on the API, or a fixed `LocalShoe`
order) deal in this order: P1, Dup, P2, Dhole, then hits.

## Hand values
1. P: A,6 → soft 17. Hit with 9 → hard 16 (not bust, ace now counts 1).
2. P: A,A → soft 12. A,A,A → soft 13. A,A,A,A → soft 14. A,A,A,A,7 → soft 21 (stands automatically). A,A,A,A,7,T → hard 21.
3. P: A,5,A,4 → soft 21 (11+5+1+4). Add K → hard 21. Add 2 → bust 23.
4. P: A,9 then hit A → soft 21 → stands automatically. It is not blackjack and pays 1:1.
5. Q,K counts as 20. J,A counts as blackjack. Code `0H` (value `"10"`) counts as 10, never 0.
6. P: 5,6,K → hard 21, pays 1:1 (not 3:2).
7. P: T,6,T → 26, busts and loses at once. The dealer later busts → the player still loses −1.

## Blackjack and peek
8. P: A,K / D: 9 → paid +1.5 at once. No action buttons appear.
9. P: A,K / D: A (hole K), insurance declined → push 0.
10. P: A,K / D: K (hole A) → push 0. No insurance prompt (up-card is not an ace).
11. P: T,9 / D: A (hole T), insurance declined → −1. The player is never offered an action.
12. P: 6,5 / D: T (hole A) → −1 only. Double is impossible because the peek ends the round first.
13. P: 8,8 / D: A (hole Q) → −1. Splitting is never offered.
14. P: T,6 / D: T (hole A) → −1. Surrender is NOT available (late surrender comes after the peek).
15. P: T,6 / D: T (hole 7) → the peek finds nothing. Surrender is offered → −0.5.
16. D: 9 up → no peek and no insurance. D: 5 up → no peek.

## Insurance
17. P: T,9, bet 2 / D: A (hole T), insurance 1 → main −2, insurance +2 → net 0.
18. Same, but hole 7 → insurance −1. Play continues. Main hand 19 vs dealer 18 → +2 → net +1.
19. Insurance stake > half the main bet → rejected.
20. P: A,K / D: A, insurance 0.5 ("even money"). Hole T → main 0 + insurance +1 = +1. Hole 6 → main +1.5, insurance −0.5 = +1. Even money pays +1 either way.
21. Basic-strategy hint against an ace up always says "decline insurance".

## Double
22. P: 6,5 / D: 6 → double, receives exactly one card, hand ends. Win → +2, loss → −2, push → 0.
23. P: 2,3 then hit 6 → hard 11 on 3 cards: Double is NOT offered. The hint resolves `D` → Hit.
24. P: A,7 / D: 3 → hint `Ds` → Double. P: A,2,5 (soft 18, 3 cards) / D: 3 → `Ds` resolves to Stand.
25. P: A,2 / D: 5 → Double. P: A,2,2 / D: 5 → hint Hit (soft 15 on 3 cards: `D` → H).
26. Double, then the card busts the hand (T,2 + double + K = 22) → −2 at once.

## Split
27. P: 8,8 / D: T (hole 7) → split → two hands, each bet 1. Each receives its second card straight away, and the hands are played from left to right.
28. Split aces: P: A,A → split → each hand gets exactly one card, then both stand. No hit, double or split buttons.
29. Split aces, each receives a K → each hand is 21, **not blackjack**. Dealer 20 → +1 each (total +2, not +3).
30. Split aces, one receives an A → A,A cannot be re-split (no RSA). It stays a soft 12 and stands.
31. 21 after a split of non-aces (split 8s, one hand draws 3 then T → 8,3,T = 21) → pays 1:1 if it beats the dealer, pushes against a dealer 21 made from three or more cards. It never meets a dealer blackjack, because the peek already ruled that out.
32. Re-split: 8,8 → 8,8 on hand 1 → split again → 3 hands → again → 4 hands. A 4th pair arriving with 4 hands already in play → split NOT offered. The hint falls back to hard 16 (no surrender after a split) → Hit vs T, Stand vs 6.
33. DAS on: split 9,9 → hand 9,2 vs 6 → Double offered. DAS off → Double NOT offered and the hint plays hard 11 as Hit.
34. K,Q is a pair (ten-values split by value). The hint says Stand. A manual split is allowed.
35. Split, then a hand busts → that hand loses its bet. The other hand still plays and the dealer still draws.
36. Surrender is not offered on any hand after a split.

## Surrender (late)
37. P: T,6 / D: 9 → hint Surrender → net −0.5.
38. P: T,5 / D: T → Surrender. P: T,5 / D: 9 → Hit (no surrender).
39. P: 8,8 / D: T (S17) → hint Split, NOT surrender.
40. Surrender disappears after any hit: P: 4,2,T (16 on 3 cards) / D: T → Surrender not offered, hint Hit.
41. Surrender off in settings → T,6 vs T → hint Hit. T,5 vs T → Hit.
42. P: A,5 (soft 16) / D: T → never surrender. Hint Hit.

## Dealer play
43. S17: D: A,6 → dealer stands on soft 17.
44. H17: D: A,6 → dealer hits. A,6,5 → hard 12, keeps hitting. A,6,4 → soft 21, stands.
45. H17 and S17: D: A,7 → stands on soft 18. D: T,6,A → hard 17, stands under both rules.
46. D: A,A,4 → soft 16 → hits. D: A,A,4,A → soft 17: S17 stands, H17 hits.
47. Every player hand busts or surrenders → the dealer reveals the hole card (it is counted) and draws nothing.
48. Player blackjack is the only hand (not split) → paid, the dealer reveals and does not draw.

## Payout variants
49. 6:5: P blackjack, bet 5 → +6. Bet 1 → +1.2 (no rounding in units; display the result with 2 decimals).
50. 6:5 with blackjack vs dealer blackjack → push 0.

## Strategy chart lookup (uses the JSON)
51. 12 vs 4 → S. 12 vs 3 → H. 11 vs A → H (S17). 11 vs A → D (H17 override applied).
52. A,8 vs 6 → S (S17). Ds (H17).
53. H17 + surrender: 15 vs A → R. 17 vs A → R. 8,8 vs A → R. With surrender off: H, S, P.
54. 6,6 vs 2: DAS → P. No DAS → H. 4,4 vs 5: DAS → P. No DAS → H (hard 8).
55. A,A when 4 hands already exist → soft 12 → H.
56. 9,9 vs 7 → S. 9,9 vs A → S. 5,5 vs 9 → D. 5,5 vs T → H.
57. Every array in every strategy JSON has exactly 10 entries. Only valid codes are used (H, S, D, Ds, P, Ph, R, -).

## Shoe, reshuffle and count
58. 6 decks, penetration 0.75 → the cut point is 234 cards dealt. A round that starts with 233 dealt is played to the end, even past 234. The reshuffle happens before the next round.
59. A round starting at exactly 234 dealt → reshuffle first, running count reset to 0.
60. Shoe runs out mid-round (force: a 1-deck shoe, penetration 0.9, rig a 4-way split): the round completes, `midRoundReshuffle` = true, no card on the table appears twice in `LocalShoe`, and the next round starts with a full shuffle.
61. Hi-Lo: deal a full 6-deck shoe to the end → RC = 0. Cards 2,6,K,A,7 → RC = 0. RC +6 with 156 cards left → TC = 6/3 = 2.
62. TC floor: RC −1 with 156 left → TC −0.33 → floor −1. RC +5 with 260 left (5 decks) → TC exactly 1.0 → 1 unit. RC +11 with 260 left → 2.2 → 2 units.
63. Bet ramp: TC ≤ 1 → 1, 2 → 2, 3 → 4, 4 → 6, 5 or more (e.g. 9) → 8.
64. Hole card: before the reveal the count excludes it. After the reveal it is included. It is always revealed by the end of the round.
65. Near the end of a shoe, 10 cards left → divisor clamped to 0.5 deck (no huge TC). Not reachable at 75% penetration, but reachable in custom settings.
66. Bet changes are rejected mid-round.

## Rules config validation
67. decks 0 or 9 → rejected (allowed 1-8). blackjackPayout 1.3 → rejected (allowed 1.5, 1.2).
68. Changing a rule mid-shoe → applies from the next round. A change of `decks` forces a new shoe.
