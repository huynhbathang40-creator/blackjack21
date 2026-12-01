import { describe, expect, it, vi } from "vitest";
import { drawSuccess, fakeFetch, jsonResponse, newShoe } from "../../tests/fixtures/api";
import { ApiShoe } from "./ApiShoe";
import { createShoe, shoeParamsFromSearch } from "./createShoe";
import { FallbackShoe } from "./FallbackShoe";
import { LocalShoe } from "./LocalShoe";
import { ShoeError } from "./types";

const noSleep = () => Promise.resolve();

describe("shoeParamsFromSearch", () => {
  it.each([
    ["", { mode: "api", seed: null }],
    ["?shoe=api", { mode: "api", seed: null }],
    ["?shoe=local", { mode: "local", seed: null }],
    ["?shoe=local&seed=42", { mode: "local", seed: 42 }],
    ["?seed=42", { mode: "api", seed: 42 }],
    ["?shoe=local&seed=4294967295", { mode: "local", seed: 4294967295 }],
    ["?shoe=local&seed=4294967296", { mode: "local", seed: null }],
    ["?shoe=local&seed=-1", { mode: "local", seed: null }],
    ["?shoe=local&seed=abc", { mode: "local", seed: null }],
    ["?shoe=local&seed=1.5", { mode: "local", seed: null }],
  ])("%s → %j", (search, expected) => {
    expect(shoeParamsFromSearch(search)).toEqual(expected);
  });
});

describe("createShoe", () => {
  it("local mode: seeded LocalShoe and no network calls at all", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const f = fakeFetch(() => jsonResponse(newShoe()));
    const shoe = createShoe({ decks: 6, mode: "local", seed: 42, onFallback: () => {}, api: { fetchImpl: f.fetch } });
    expect(shoe).toBeInstanceOf(LocalShoe);
    await shoe.draw(4);
    expect(f.calls).toEqual([]);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
    const again = createShoe({ decks: 6, mode: "local", seed: 42, onFallback: () => {} });
    const first = new LocalShoe({ decks: 6, seed: 42 }).drawSync(4);
    expect(await again.draw(4)).toEqual(first);
  });

  it("api mode: serves from the API while it works", async () => {
    const onFallback = vi.fn();
    const f = fakeFetch((url) => (url.includes("/draw/") ? jsonResponse(drawSuccess(310)) : jsonResponse(newShoe(6))));
    const shoe = createShoe({ decks: 6, mode: "api", seed: 1, onFallback, api: { fetchImpl: f.fetch, storage: null, sleep: noSleep } });
    expect(shoe).toBeInstanceOf(FallbackShoe);
    expect(shoe.remaining()).toBe(312); // before the API answers
    await shoe.draw(2);
    expect(shoe.source).toBe("api");
    expect(onFallback).not.toHaveBeenCalled();
  });

  it("api mode, network down at start → LocalShoe, onFallback once, no retry storm", async () => {
    const onFallback = vi.fn();
    const f = fakeFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    const shoe = createShoe({ decks: 6, mode: "api", seed: 7, onFallback, api: { fetchImpl: f.fetch, storage: null, sleep: noSleep } });
    const cards = await shoe.draw(4);
    expect(cards).toHaveLength(4);
    expect(shoe.source).toBe("local");
    expect(onFallback).toHaveBeenCalledTimes(1);
    expect(onFallback.mock.calls[0]![0]).toBeInstanceOf(ShoeError);
    expect(f.calls).toHaveLength(2); // 1 attempt + 1 retry (US-10)
    await shoe.draw(4);
    await shoe.shuffle();
    expect(f.calls).toHaveLength(2); // never flaps back to the API
    expect(cards).toEqual(new LocalShoe({ decks: 6, seed: 7 }).drawSync(4));
  });
});

describe("FallbackShoe", () => {
  function failingApiShoe() {
    let fail = false;
    const f = fakeFetch((url) => {
      if (fail) throw new TypeError("Failed to fetch");
      return url.includes("/draw/") ? jsonResponse(drawSuccess(310)) : jsonResponse(newShoe(6));
    });
    return { primary: ApiShoe.create({ decks: 6, fetchImpl: f.fetch, storage: null, sleep: noSleep }), breakIt: () => (fail = true), f };
  }

  it("swaps permanently on the first ShoeError mid-session and bumps generation", async () => {
    const onFallback = vi.fn();
    const p = failingApiShoe();
    const shoe = new FallbackShoe({ decks: 6, primary: p.primary, fallback: () => new LocalShoe({ decks: 6, seed: 3 }), onFallback });
    await shoe.draw(2);
    const g = shoe.generation;
    expect(shoe.source).toBe("api");
    p.breakIt();
    await expect(shoe.draw(2)).resolves.toHaveLength(2);
    expect(shoe.source).toBe("local");
    expect(shoe.isFallback).toBe(true);
    expect(shoe.generation).toBe(g + 1);
    expect(onFallback).toHaveBeenCalledTimes(1);
    const calls = p.f.calls.length;
    await shoe.draw(2);
    expect(p.f.calls.length).toBe(calls);
  });

  it("swaps when the shuffle call fails", async () => {
    const onFallback = vi.fn();
    const p = failingApiShoe();
    const shoe = new FallbackShoe({ decks: 6, primary: p.primary, fallback: () => new LocalShoe({ decks: 6, seed: 3 }), onFallback });
    await shoe.whenReady();
    p.breakIt();
    await shoe.shuffle();
    expect(shoe.source).toBe("local");
    expect(shoe.remaining()).toBe(312);
    expect(onFallback).toHaveBeenCalledTimes(1);
  });

  it("rethrows non-ShoeErrors (programmer errors)", async () => {
    const bad = { decks: 6, totalCards: 312, source: "api" as const, generation: 0, remaining: () => 312, draw: () => Promise.reject(new RangeError("bug")), shuffle: () => Promise.resolve() };
    const shoe = new FallbackShoe({ decks: 6, primary: Promise.resolve(bad), fallback: () => new LocalShoe({ decks: 6, seed: 1 }), onFallback: () => {} });
    await expect(shoe.draw(1)).rejects.toBeInstanceOf(RangeError);
  });

  it("falls back when the primary is not ready by the deadline (US-10: within ~5 s)", async () => {
    vi.useFakeTimers();
    try {
      const onFallback = vi.fn();
      const never = new Promise<never>(() => {});
      const shoe = new FallbackShoe({ decks: 6, primary: never, fallback: () => new LocalShoe({ decks: 6, seed: 9 }), onFallback, readyTimeoutMs: 5000 });
      const drawn = shoe.draw(4);
      await vi.advanceTimersByTimeAsync(4999);
      expect(onFallback).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await expect(drawn).resolves.toHaveLength(4);
      expect(shoe.source).toBe("local");
      expect(onFallback).toHaveBeenCalledTimes(1);
      expect(onFallback.mock.calls[0]![0]).toMatchObject({ kind: "timeout" });
    } finally {
      vi.useRealTimers();
    }
  });
});
