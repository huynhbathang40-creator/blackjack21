# Deck of Cards API — Research Notes

Researched: 2026-12-01
Sources:
- Official docs: https://deckofcardsapi.com/
- Server source code (MIT licensed, Django): https://github.com/crobertsbmw/deckofcards
  (`deck/urls.py`, `deck/views.py`, `deck/models.py` on `master`, last commit Jul 2025)

## TL;DR

- Free, **no API key, no sign-up**. Plain `GET` (or `POST`) requests that return JSON.
- Sends `Access-Control-Allow-Origin: *`, so you can call it **straight from browser JavaScript**.
- A "deck" is a server-side object identified by a 12-character `deck_id`. It can hold
  **1–20 standard decks** (a "shoe"). Blackjack usually uses 6.
- Decks are **deleted after two weeks with no activity**.
- No rate limit is published, but the docs ask you to be polite: cache results, don't hammer it.
- **Important gotcha for blackjack:** the "piles" feature (player hands, discard tray)
  **does not work with multi-deck shoes**. Track hands and discards in your own code.

## Base URL

```
https://deckofcardsapi.com/api/
```

Every endpoint ends in a trailing slash. Parameters can be sent as query-string (GET) or
form fields (POST); the server reads either.

## Card model

### Card codes

Each card is a two-character, case-insensitive code: **value + suit**.

| Part  | Possible characters |
|-------|---------------------|
| Value | `A` (ace), `2`–`9`, `0` (**ten** — note: zero, not "10"), `J`, `Q`, `K`, `X` (joker) |
| Suit  | `S` spades, `D` diamonds, `C` clubs, `H` hearts; jokers use `1` (black) and `2` (red) |

The full 52-card order of an unshuffled deck is spades, diamonds, clubs, hearts, each
A, 2…9, 0, J, Q, K. Jokers (only if `jokers_enabled=true`) are `X1` and `X2`.

### Card object returned by the API

```json
{
  "code": "6H",
  "image": "https://deckofcardsapi.com/static/img/6H.png",
  "images": {
    "svg": "https://deckofcardsapi.com/static/img/6H.svg",
    "png": "https://deckofcardsapi.com/static/img/6H.png"
  },
  "value": "6",
  "suit": "HEARTS"
}
```

`value` is always a **string**: `"2"`…`"9"`, `"10"`, `"JACK"`, `"QUEEN"`, `"KING"`,
`"ACE"`, `"JOKER"`. `suit` is `"SPADES"`, `"DIAMONDS"`, `"CLUBS"`, `"HEARTS"` (or
`"BLACK"` / `"RED"` for jokers).

Quirk: the ace of diamonds image is `aceDiamonds.png` / `aceDiamonds.svg`, not `AD.png`.
Always use the `image` URL the API returns rather than building it yourself.

Card back image: `https://deckofcardsapi.com/static/img/back.png`

## Endpoints

### 1. Create a new shuffled deck (shoe)

```
GET /api/deck/new/shuffle/?deck_count=6
```

| Param            | Default | Notes |
|------------------|---------|-------|
| `deck_count`     | 1       | Min 1, max 20. Errors outside that range. |
| `cards`          | all 52  | Comma-separated codes for a partial deck (see #5). |
| `jokers_enabled` | false   | `true` adds X1/X2 to each deck. |

```json
{ "success": true, "deck_id": "3p40paa87x90", "shuffled": true, "remaining": 312 }
```

### 2. Create a new unshuffled deck

```
GET /api/deck/new/
```

Same params as above. Returns `"shuffled": false`; cards are in factory order.

### 3. Draw cards

```
GET /api/deck/<deck_id>/draw/?count=2
GET /api/deck/new/draw/?count=2&deck_count=6     # create + shuffle + draw in one call
```

| Param   | Default | Notes |
|---------|---------|-------|
| `count` | 1       | Number of cards to draw from the top of the stack. |

```json
{
  "success": true,
  "deck_id": "kxozasf3edqu",
  "cards": [ { "code": "6H", "value": "6", "suit": "HEARTS", "image": "...", "images": {...} },
             { "code": "5S", "value": "5", "suit": "SPADES", "image": "...", "images": {...} } ],
  "remaining": 50
}
```

If you ask for more cards than remain, you get `"success": false`, an `error` message
("Not enough cards remaining to draw N additional"), **and whatever cards were left are
still drawn and returned**. Check `remaining` before drawing.

### 4. Reshuffle

```
GET /api/deck/<deck_id>/shuffle/                  # full reset: ALL cards back + shuffle
GET /api/deck/<deck_id>/shuffle/?remaining=true   # shuffle only the undrawn stack
```

- Without `remaining=true`, the deck is rebuilt from scratch with the same `deck_count`
  (and the same partial-deck contents, if any), **all piles are cleared**, and it's shuffled.
  This is what you want when the dealer hits the cut card and reshuffles the shoe.
- With `remaining=true`, only cards still in the stack are shuffled; drawn cards and piles
  are left alone.

### 5. Partial deck

```
GET /api/deck/new/shuffle/?cards=AS,2S,KS,AD,2D,KD
```

Only the listed codes are used (invalid codes are silently dropped). Combined with
`deck_count`, the subset is repeated that many times. The subset is remembered for
future reshuffles of that deck. Useful for **testing specific situations** (e.g. a deck
of only aces and tens to force blackjacks, or only 8s to test splitting).

### 6. Deck info (undocumented on the website, present in source)

```
GET /api/deck/<deck_id>/
```

```json
{ "success": true, "deck_id": "3p40paa87x90", "remaining": 280, "shuffled": true }
```

Handy for checking that a stored `deck_id` still exists (it 404s after expiry).

### 7. Return cards to the deck

```
GET /api/deck/<deck_id>/return/                       # every drawn card not in a pile
GET /api/deck/<deck_id>/return/?cards=AS,2S           # specific drawn cards
GET /api/deck/<deck_id>/pile/<pile>/return/           # whole pile
GET /api/deck/<deck_id>/pile/<pile>/return/?cards=AS  # specific cards from a pile
```

Returned cards go on the **bottom** of the stack (they are appended, not shuffled in).

### 8. Piles (hands, discard tray, …)

Piles are named lists of drawn cards, created on the fly.

```
GET /api/deck/<deck_id>/pile/<pile_name>/add/?cards=AS,2S
GET /api/deck/<deck_id>/pile/<pile_name>/list/
GET /api/deck/<deck_id>/pile/list/                    # all piles with their cards (undocumented, added Jul 2025)
GET /api/deck/<deck_id>/pile/<pile_name>/shuffle/
GET /api/deck/<deck_id>/pile/<pile_name>/draw/?count=2         # from the top (last added)
GET /api/deck/<deck_id>/pile/<pile_name>/draw/?cards=AS        # specific cards
GET /api/deck/<deck_id>/pile/<pile_name>/draw/bottom/?count=1
GET /api/deck/<deck_id>/pile/<pile_name>/draw/random/?count=1
```

Example pile response:

```json
{ "success": true, "deck_id": "3p40paa87x90", "remaining": 12,
  "piles": { "discard": { "remaining": 2 } } }
```

**Why piles break with multiple decks:** when you add a card to a pile, the server only
accepts codes that are *not still in the undrawn stack*. In a 6-deck shoe, after you draw
one `KH` there are still five other `KH` in the stack, so adding `KH` to a pile is silently
ignored. The docs say piles "will not work with multiple decks", and the source shows why.

## Errors

All responses include `"success": true|false`. Failures add an `"error"` string.

| Situation | HTTP | Error text |
|-----------|------|------------|
| Unknown or expired `deck_id` | 404 | `Deck ID does not exist.` |
| `deck_count` > 20 / < 1 | 200 | `The max number of Decks is 20.` / `The min number of Decks is 1.` |
| Drawing more than remain | 200 | `Not enough cards remaining to draw N additional` |
| Pile doesn't exist (return) | 404 | `The pile, X does not exist.` |
| Pile add with no `cards` | 404 | `You must specify cards to add to the pile.` |
| Pile draw of missing card / too many | 404 | `The pile, X does not contain the requested cards.` / `Not enough cards…` |
| Shuffling/drawing from a pile name that was never created | 500 | (unhandled server error) |

Don't rely on HTTP status alone; check `success`.

## Behaviour details that matter

- **Randomness:** shuffling uses Python's `random.shuffle` (Mersenne Twister). Fine for a
  game or simulation, not cryptographically secure. You can't seed it, so runs are not
  reproducible.
- **Persistence:** deck state lives in the server's database. Every call is a network
  round-trip (typically tens to hundreds of ms).
- **Expiry:** a deck untouched for two weeks is thrown away.
- **No auth means no privacy:** anyone with a `deck_id` can draw from that deck.
- **No cut card / penetration feature:** you decide when to reshuffle by watching
  `remaining`.
- **Self-hostable:** the project is MIT-licensed Django with a Dockerfile
  (`docker build -t deckofcards . && docker run -p 8000:8000 deckofcards:latest`), so you
  can run your own copy if you need it offline or want to avoid the public server's limits.
- Doc examples sometimes show `remaining` as a string (`"42"`); the current source returns
  integers. Parse defensively.

## Quick test from a terminal

```bash
curl "https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=6"
```

```bash
curl "https://deckofcardsapi.com/api/deck/<deck_id>/draw/?count=4"
```

Or paste the URLs into a browser address bar.
