/** Deck of Cards API response fixtures (shapes from docs/deck-of-cards-api.md). */
export const DECK_ID = "3p40paa87x90";

export const newShoe = (decks = 6) => ({ success: true, deck_id: DECK_ID, shuffled: true, remaining: decks * 52 });

export const drawSuccess = (remaining: number) => ({
  success: true,
  deck_id: DECK_ID,
  cards: [
    { code: "AS", image: "https://deckofcardsapi.com/static/img/AS.png", value: "ACE", suit: "SPADES" },
    { code: "0H", image: "https://deckofcardsapi.com/static/img/0H.png", value: "10", suit: "HEARTS" },
  ],
  remaining,
});

export const overDraw = {
  success: false,
  deck_id: DECK_ID,
  cards: [{ code: "KD", image: "https://deckofcardsapi.com/static/img/KD.png", value: "KING", suit: "DIAMONDS" }],
  remaining: 0,
  error: "Not enough cards remaining to draw 2 additional",
};

export const notFound = { success: false, error: "Deck ID does not exist." };

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

type Route = (url: string) => Response | Promise<Response>;

/** Fake fetch: routes by URL; records every call. */
export function fakeFetch(route: Route) {
  const calls: string[] = [];
  const fn = ((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push(url);
    return Promise.resolve().then(() => route(url));
  }) as typeof fetch;
  return { fetch: fn, calls };
}

/** Minimal in-memory Storage. */
export class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  clear() {
    this.m.clear();
  }
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
}
