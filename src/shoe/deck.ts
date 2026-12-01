import { makeCard, SUITS, VALUES, type Card } from "../engine/cards";

export const API_IMAGE_BASE = "https://deckofcardsapi.com/static/img";
export const CARD_BACK_IMAGE = `${API_IMAGE_BASE}/back.png`;

/** API image URL for a card code. The ace of diamonds is the API's one exception. */
export function imageForCode(code: string): string {
  return code === "AD" ? `${API_IMAGE_BASE}/aceDiamonds.png` : `${API_IMAGE_BASE}/${code}.png`;
}

/** decks × 52 cards in API format (ten = code "0", value "10"), unshuffled. */
export function buildCards(decks: number): Card[] {
  const one: Card[] = [];
  for (const suit of SUITS) {
    for (const value of VALUES) {
      const c = makeCard(value, suit);
      one.push({ ...c, image: imageForCode(c.code) });
    }
  }
  const out: Card[] = [];
  for (let d = 0; d < decks; d++) out.push(...one);
  return out;
}
