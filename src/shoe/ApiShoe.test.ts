import { describe, expect, it, vi } from "vitest";
import { DECK_ID, drawSuccess, fakeFetch, jsonResponse, MemoryStorage, newShoe, notFound, overDraw } from "../../tests/fixtures/api";
import { ApiShoe, DECK_STORAGE_KEY } from "./ApiShoe";
import { ShoeError } from "./types";

const BASE = "https://deckofcardsapi.com/api";
const noSleep = () => Promise.resolve();

function sleepRecorder() {
  const waits: number[] = [];
  return { waits, sleep: (ms: number) => (waits.push(ms), Promise.resolve()) };
}

describe("ApiShoe.create", () => {
  it("creates a new shuffled shoe and caches the deck id", async () => {
    const storage = new MemoryStorage();
    const f = fakeFetch(() => jsonResponse(newShoe(6)));
    const shoe = await ApiShoe.create({ decks: 6, fetchImpl: f.fetch, storage, sleep: noSleep });
    expect(f.calls).toEqual([`${BASE}/deck/new/shuffle/?deck_count=6`]);
    expect(shoe.remaining()).toBe(312);
    expect(shoe.totalCards).toBe(312);
    expect(shoe.source).toBe("api");
    expect(JSON.parse(storage.getItem(DECK_STORAGE_KEY)!)).toEqual({ deckId: DECK_ID, decks: 6 });
  });

  it("reuses a cached deck id with matching decks: validate, then full reshuffle", async () => {
    const storage = new MemoryStorage();
    storage.setItem(DECK_STORAGE_KEY, JSON.stringify({ deckId: DECK_ID, decks: 6 }));
    const f = fakeFetch(() => jsonResponse({ ...newShoe(6), remaining: 100 }));
    await ApiShoe.create({ decks: 6, fetchImpl: f.fetch, storage, sleep: noSleep });
    expect(f.calls).toEqual([`${BASE}/deck/${DECK_ID}/`, `${BASE}/deck/${DECK_ID}/shuffle/`]);
  });

  it("ignores a cached deck with a different deck count", async () => {
    const storage = new MemoryStorage();
    storage.setItem(DECK_STORAGE_KEY, JSON.stringify({ deckId: "old", decks: 2 }));
    const f = fakeFetch(() => jsonResponse(newShoe(6)));
    await ApiShoe.create({ decks: 6, fetchImpl: f.fetch, storage, sleep: noSleep });
    expect(f.calls).toEqual([`${BASE}/deck/new/shuffle/?deck_count=6`]);
  });

  it("404 on a cached (expired) deck → creates a new one", async () => {
    const storage = new MemoryStorage();
    storage.setItem(DECK_STORAGE_KEY, JSON.stringify({ deckId: "expired", decks: 6 }));
    const f = fakeFetch((url) => (url.includes("/expired/") ? jsonResponse(notFound, 404) : jsonResponse(newShoe(6))));
    const shoe = await ApiShoe.create({ decks: 6, fetchImpl: f.fetch, storage, sleep: noSleep });
    expect(f.calls).toEqual([`${BASE}/deck/expired/`, `${BASE}/deck/new/shuffle/?deck_count=6`]);
    expect(shoe.id).toBe(DECK_ID);
  });

  it("works when storage throws (private mode)", async () => {
    const storage = new MemoryStorage();
    storage.getItem = () => {
      throw new Error("SecurityError");
    };
    storage.setItem = () => {
      throw new Error("QuotaExceeded");
    };
    const f = fakeFetch(() => jsonResponse(newShoe(6)));
    await expect(ApiShoe.create({ decks: 6, fetchImpl: f.fetch, storage, sleep: noSleep })).resolves.toBeInstanceOf(ApiShoe);
  });

  it("API failure with HTTP 200 (success:false) is a ShoeError('api')", async () => {
    const f = fakeFetch(() => jsonResponse({ success: false, error: "The max number of Decks is 20." }));
    await expect(ApiShoe.create({ decks: 6, fetchImpl: f.fetch, storage: null, sleep: noSleep })).rejects.toMatchObject({ kind: "api" });
    expect(f.calls).toHaveLength(1); // no retry on API errors
  });
});

describe("ApiShoe.draw", () => {
  async function shoeWith(
    route: (url: string) => Response,
    extra: { sleep?: (ms: number) => Promise<void> } = {},
    more: { now?: () => number } = {},
  ) {
    const f = fakeFetch((url) => (url.includes("/new/shuffle/") ? jsonResponse(newShoe(6)) : route(url)));
    const shoe = await ApiShoe.create({ decks: 6, fetchImpl: f.fetch, storage: null, sleep: extra.sleep ?? noSleep, ...more });
    return { shoe, f };
  }

  it("success: returns API-format cards and updates remaining", async () => {
    const { shoe, f } = await shoeWith(() => jsonResponse(drawSuccess(310)));
    const cards = await shoe.draw(2);
    expect(f.calls.at(-1)).toBe(`${BASE}/deck/${DECK_ID}/draw/?count=2`);
    expect(cards).toEqual([
      { code: "AS", value: "ACE", suit: "SPADES", image: "https://deckofcardsapi.com/static/img/AS.png" },
      { code: "0H", value: "10", suit: "HEARTS", image: "https://deckofcardsapi.com/static/img/0H.png" },
    ]);
    expect(shoe.remaining()).toBe(310);
  });

  it("parses remaining defensively (string)", async () => {
    const { shoe } = await shoeWith(() => jsonResponse({ ...drawSuccess(300), remaining: "300" }));
    await shoe.draw(2);
    expect(shoe.remaining()).toBe(300);
  });

  it("over-draw (success:false with partial cards) throws ShoeError('api') without retrying", async () => {
    const { shoe, f } = await shoeWith(() => jsonResponse(overDraw));
    const err = await shoe.draw(2).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ShoeError);
    expect((err as ShoeError).kind).toBe("api");
    expect(f.calls.filter((u) => u.includes("/draw/"))).toHaveLength(1);
  });

  it("reshuffles first when fewer cards remain than requested (generation++)", async () => {
    const f = fakeFetch((url) => {
      if (url.includes("/new/shuffle/")) return jsonResponse({ ...newShoe(6), remaining: 1 });
      if (url.endsWith("/shuffle/")) return jsonResponse(newShoe(6));
      return jsonResponse(drawSuccess(310));
    });
    const shoe = await ApiShoe.create({ decks: 6, fetchImpl: f.fetch, storage: null, sleep: noSleep });
    expect(shoe.generation).toBe(0);
    await shoe.draw(2);
    expect(f.calls).toEqual([
      `${BASE}/deck/new/shuffle/?deck_count=6`,
      `${BASE}/deck/${DECK_ID}/shuffle/`,
      `${BASE}/deck/${DECK_ID}/draw/?count=2`,
    ]);
    expect(shoe.generation).toBe(1);
  });

  it("404 on draw (deck expired mid-session) → new deck once, then draw", async () => {
    let drawCalls = 0;
    const { shoe, f } = await shoeWith((url) => {
      if (url.includes("/draw/")) return ++drawCalls === 1 ? jsonResponse(notFound, 404) : jsonResponse(drawSuccess(310));
      return jsonResponse(newShoe(6));
    });
    await expect(shoe.draw(2)).resolves.toHaveLength(2);
    expect(f.calls.filter((u) => u.includes("/new/shuffle/"))).toHaveLength(2);
    expect(shoe.generation).toBe(1);
  });

  it("network error: at most 1 retry with 300 ms backoff, then ShoeError('network')", async () => {
    const rec = sleepRecorder();
    const { shoe, f } = await shoeWith(() => {
      throw new TypeError("Failed to fetch");
    }, rec);
    await expect(shoe.draw(2)).rejects.toMatchObject({ name: "ShoeError", kind: "network" });
    expect(f.calls.filter((u) => u.includes("/draw/"))).toHaveLength(2);
    expect(rec.waits).toEqual([300]);
  });

  it("skips the retry when the 5 s call budget is nearly spent", async () => {
    let t = 0;
    const rec = sleepRecorder();
    const { shoe, f } = await shoeWith(() => {
      t += 4600; // the first attempt took 4.6 s before failing
      throw new TypeError("Failed to fetch");
    }, rec, { now: () => t });
    await expect(shoe.draw(2)).rejects.toMatchObject({ kind: "network" });
    expect(f.calls.filter((u) => u.includes("/draw/"))).toHaveLength(1);
    expect(rec.waits).toEqual([]);
  });

  it("recovers when a retry succeeds", async () => {
    let n = 0;
    const { shoe } = await shoeWith(() => {
      if (++n === 1) throw new TypeError("Failed to fetch");
      return jsonResponse(drawSuccess(310));
    });
    await expect(shoe.draw(2)).resolves.toHaveLength(2);
  });

  it("HTTP 5xx is retried like a network error", async () => {
    const { shoe, f } = await shoeWith(() => new Response("oops", { status: 503 }));
    await expect(shoe.draw(2)).rejects.toMatchObject({ kind: "network" });
    expect(f.calls.filter((u) => u.includes("/draw/"))).toHaveLength(2);
  });

  it("times out a hanging request with AbortController", async () => {
    const hanging = ((_url: string, init?: RequestInit) =>
      new Promise<Response>((_res, rej) => {
        init?.signal?.addEventListener("abort", () => rej(new DOMException("Aborted", "AbortError")));
      })) as typeof fetch;
    const routed = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      return url.includes("/new/shuffle/") ? jsonResponse(newShoe(6)) : hanging(url, init);
    }) as typeof fetch;
    const slow = await ApiShoe.create({ decks: 6, fetchImpl: routed, storage: null, sleep: noSleep, timeoutMs: 5, maxRetries: 0 });
    await expect(slow.draw(1)).rejects.toMatchObject({ kind: "timeout" });
    expect(slow.remaining()).toBe(312);
  });

  it("never touches the global fetch when one is injected", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const { shoe } = await shoeWith(() => jsonResponse(drawSuccess(310)));
    await shoe.draw(2);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
