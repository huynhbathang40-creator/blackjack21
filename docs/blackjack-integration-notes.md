# Using the Deck of Cards API for a Blackjack Strategy Tester

Planning notes for the future game. Read `deck-of-cards-api.md` first for the endpoint
reference. Nothing here is built yet.

## Mapping a blackjack round onto the API

| Blackjack step | API call |
|----------------|----------|
| Open a 6-deck shoe | `GET /api/deck/new/shuffle/?deck_count=6` → save `deck_id` |
| Initial deal (player, dealer, player, dealer) | `GET /api/deck/<id>/draw/?count=4`, then hand the cards out in order in your own code |
| Hit / double / split card | `GET /api/deck/<id>/draw/?count=1` |
| Check shoe depth (for the cut card) | read `remaining` from any draw response |
| Reshuffle when the cut card comes out | `GET /api/deck/<id>/shuffle/` (resets the full shoe) |
| Card artwork | use each card's `image` / `images.svg`; face-down hole card uses `static/img/back.png` |

**Keep hands, the discard tray and the running count in your own state**, not in API
piles, because piles don't work with multi-deck shoes (see the API notes).

## Converting API cards to blackjack values

```js
function cardPoints(card) {
  if (card.value === "ACE") return 11;               // drop to 1 when the hand would bust
  if (["KING", "QUEEN", "JACK", "10"].includes(card.value)) return 10;
  return Number(card.value);                          // "2".."9"
}

function handTotal(cards) {
  let total = 0, aces = 0;
  for (const c of cards) {
    total += cardPoints(c);
    if (c.value === "ACE") aces++;
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return { total, soft: aces > 0 };                   // soft = an ace is still counted as 11
}
```

Remember the code for ten is `0` (`"0H"`), while `value` is `"10"`. Use `value` for game
logic and `code` only as an ID.

## Card-counting tags (for strategy experiments)

Hi-Lo, the most common system, keyed on the API's `value` field:

| `value` | Tag |
|---------|-----|
| `"2"`–`"6"` | +1 |
| `"7"`–`"9"` | 0 |
| `"10"`, `"JACK"`, `"QUEEN"`, `"KING"`, `"ACE"` | −1 |

- **Running count** = sum of tags of every card seen since the last shuffle (reset to 0 when you call `/shuffle/`).
- **True count** = running count ÷ decks remaining, where decks remaining = `remaining / 52`.

Other systems you might test the same way: KO (7 also +1, unbalanced), Hi-Opt I, Omega II,
Zen Count. A table of tag values per system would make these pluggable.

## Strategy experiments this setup supports

- Basic strategy vs. "never bust", "mimic the dealer", or random play.
- Bet spreading by true count (e.g. 1–8 units).
- Count-based deviations (the "Illustrious 18", such as standing on 16 vs. 10 at TC ≥ 0).
- Rule variants: dealer hits/stands soft 17, 3:2 vs 6:5 blackjack payout, double after
  split, surrender, number of decks (1–20 via `deck_count`), penetration (reshuffle when
  `remaining` drops below a threshold).
- Forced scenarios with partial decks, e.g. `?cards=8S,8D,8C,8H,0S,0D` to test splitting 8s.

## Biggest design decision: API vs. local shoe

The API is great for a **playable, visual game**, but slow for **statistics**:

- Every draw is a network round trip. Simulating 1,000,000 hands (a typical number to get
  a stable edge estimate) would mean millions of HTTP calls, take days, and abuse a free
  service.
- You can't seed its shuffle, so you can't replay the exact same shoe under two strategies.

Recommended architecture:

1. **Write a small `Shoe` interface** in your code: `draw()`, `remaining()`, `shuffle()`.
2. **`ApiShoe`** implements it with the Deck of Cards API, for interactive play with real
   card images.
3. **`LocalShoe`** implements it with an in-memory array + a seedable shuffle
   (Fisher–Yates), for running fast bulk simulations and same-shoe A/B comparisons
   between strategies.
4. Game logic, strategies and counting only talk to the `Shoe` interface, so they work
   with either.

This keeps the API in the project (and the free card art) without making experiments
depend on network speed. If you outgrow the public server, the API itself can be
self-hosted with Docker.

## Practical tips

- Cache the `deck_id` (e.g. in `localStorage`) and validate it with
  `GET /api/deck/<id>/` on startup; create a new shoe on a 404.
- Draw the initial 4 cards in one request instead of four.
- Always check `success` and `remaining`; an over-draw still consumes the leftover cards.
- Preload card images once (52 PNG/SVGs) to avoid flicker.
- Keep the dealer's hole card hidden in the UI but count it only when revealed.
