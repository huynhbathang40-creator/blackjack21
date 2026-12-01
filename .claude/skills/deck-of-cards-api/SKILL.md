---
name: deck-of-cards-api
description: Correct use of the Deck of Cards API (deckofcardsapi.com) for the blackjack app - endpoints for creating a multi-deck shoe, drawing, reshuffling and checking a deck, card codes and value strings, error handling, quirks (ten is code 0, piles fail with multiple decks, over-draw behaviour, 2-week expiry) and the ApiShoe pattern. Use when designing, implementing or testing anything that calls the Deck of Cards API or displays its card images.
---

# Deck of Cards API

Full research reference: [docs/deck-of-cards-api.md](../../../docs/deck-of-cards-api.md).
Read it when you need an endpoint not listed here.

## Endpoints this project uses

Base: `https://deckofcardsapi.com/api` (or the Netlify proxy path `/api/deck/...`
if Skye set one up). No key, CORS enabled, trailing slashes required.

| Purpose | Request | Key response fields |
|---|---|---|
| New shuffled shoe | `GET /deck/new/shuffle/?deck_count=6` | `deck_id`, `remaining` |
| Draw | `GET /deck/{id}/draw/?count=4` | `cards[]`, `remaining` |
| Reshuffle whole shoe | `GET /deck/{id}/shuffle/` | `remaining` (full again) |
| Check deck exists | `GET /deck/{id}/` | 404 if expired |

## Card fields
`code` (`"0H"` = ten of hearts), `value` (`"2"`…`"10"`, `"JACK"`, `"QUEEN"`, `"KING"`,
`"ACE"`), `suit` (`"HEARTS"`…), `image`, `images.svg`, `images.png`.
Use `value` for logic and the returned `image` URL for display (the ace of diamonds
image is `aceDiamonds.png`, so never build URLs from `code`). Card back:
`https://deckofcardsapi.com/static/img/back.png`.

## Must-handle behaviour
- Always check `success`; errors return `{ "success": false, "error": "..." }`, often
  with HTTP 200.
- Over-draw returns `success: false` **and still deals the cards that were left**.
  Check `remaining` before drawing; reshuffle between rounds at the cut card.
- Unknown/expired `deck_id` → HTTP 404 `Deck ID does not exist.` → create a new shoe.
- Decks expire after 2 weeks idle. Cache `deck_id` in `localStorage` (wrapped in
  try/catch) and validate on load.
- **Don't use piles** for hands or discards: they silently fail with multi-deck shoes.
  Keep hands, discards and counts in app state.
- `deck_count` range is 1–20.

## ApiShoe contract

```ts
interface Shoe {
  draw(count: number): Promise<Card[]>;   // throws ShoeError on failure
  remaining(): number;
  shuffle(): Promise<void>;
}
```

- Draw the initial 4 cards in one request.
- On network failure or repeated errors: switch to `LocalShoe` and tell the UI
  (Juniper's error state), no retry storms (max 1 retry, 4 s timeout per request, fall back within ~5 s).
- Never use the API for bulk simulation; that runs on `LocalShoe`.

## Test fixtures
Mock responses for tests: success draw, over-draw (`success: false` with partial
cards), 404 expired deck, network error.
