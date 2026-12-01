import { describe, expect, it } from "vitest";
import { buildCards, imageForCode } from "./deck";
import { LocalShoe } from "./LocalShoe";
import { mulberry32, shuffleInPlace } from "./rng";

describe("rng", () => {
  it("mulberry32 is deterministic per seed and in [0, 1)", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const xs = Array.from({ length: 1000 }, () => a());
    expect(xs).toEqual(Array.from({ length: 1000 }, () => b()));
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(mulberry32(43)()).not.toBe(mulberry32(42)());
  });

  it("Fisher–Yates keeps every element", () => {
    const arr = Array.from({ length: 100 }, (_, i) => i);
    shuffleInPlace(arr, mulberry32(1));
    expect([...arr].sort((x, y) => x - y)).toEqual(Array.from({ length: 100 }, (_, i) => i));
    expect(arr).not.toEqual(Array.from({ length: 100 }, (_, i) => i));
  });

  it("Fisher–Yates is roughly uniform (first position over 52 cards)", () => {
    const rand = mulberry32(7);
    const counts = new Array<number>(52).fill(0);
    for (let n = 0; n < 52_000; n++) {
      const arr = Array.from({ length: 52 }, (_, i) => i);
      shuffleInPlace(arr, rand);
      counts[arr[0]!]!++;
    }
    for (const c of counts) expect(Math.abs(c - 1000)).toBeLessThan(160); // ~5 SD
  });
});

describe("deck", () => {
  it("builds decks × 52 cards in API format (ten = code 0, value '10')", () => {
    const c = buildCards(6);
    expect(c).toHaveLength(312);
    expect(new Set(buildCards(1).map((x) => x.code)).size).toBe(52);
    const ten = c.find((x) => x.value === "10")!;
    expect(ten.code[0]).toBe("0");
    expect(c.filter((x) => x.value === "ACE")).toHaveLength(24);
  });

  it("uses the API image URLs, with aceDiamonds.png for AD", () => {
    expect(imageForCode("AD")).toBe("https://deckofcardsapi.com/static/img/aceDiamonds.png");
    expect(imageForCode("0H")).toBe("https://deckofcardsapi.com/static/img/0H.png");
  });
});

describe("LocalShoe", () => {
  it("a seed reproduces the whole session, across reshuffles", async () => {
    const a = new LocalShoe({ decks: 2, seed: 42 });
    const b = new LocalShoe({ decks: 2, seed: 42 });
    expect(a.drawSync(20)).toEqual(b.drawSync(20));
    a.shuffleSync();
    await b.shuffle();
    expect(a.drawSync(20)).toEqual(await b.draw(20));
    expect(new LocalShoe({ decks: 2, seed: 43 }).drawSync(20)).not.toEqual(new LocalShoe({ decks: 2, seed: 42 }).drawSync(20));
  });

  it("tracks remaining, dealt and generation", () => {
    const s = new LocalShoe({ decks: 6, seed: 1 });
    expect(s.totalCards).toBe(312);
    expect(s.remaining()).toBe(312);
    s.drawSync(10);
    expect(s.remaining()).toBe(302);
    expect(s.dealt()).toBe(10);
    const g = s.generation;
    s.shuffleSync();
    expect(s.remaining()).toBe(312);
    expect(s.generation).toBe(g + 1);
    expect(s.source).toBe("local");
  });

  it("each shoe holds exactly decks × 52 cards of each composition", () => {
    const s = new LocalShoe({ decks: 6, seed: 5 });
    const all = s.drawSync(312);
    const byCode = new Map<string, number>();
    for (const c of all) byCode.set(c.code, (byCode.get(c.code) ?? 0) + 1);
    expect(byCode.size).toBe(52);
    expect([...byCode.values()].every((n) => n === 6)).toBe(true);
  });

  it("60: mid-round run-out reshuffles the tray only; table cards never appear twice", () => {
    const s = new LocalShoe({ decks: 1, seed: 11 });
    s.drawSync(45); // earlier rounds → discard tray
    s.markRoundStart();
    const table = s.drawSync(5); // a 4-way split round in progress
    expect(s.remaining()).toBe(2);
    const g = s.generation;
    const more = s.drawSync(4); // not enough left → emergency reshuffle
    expect(s.midRoundReshuffle).toBe(true);
    expect(s.generation).toBe(g + 1);
    const codes = [...table, ...more].map((c) => c.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(s.remaining()).toBe(47 - 4); // tray 45 + 2 undealt
    s.markRoundStart();
    expect(s.midRoundReshuffle).toBe(false);
  });

  it("falls back to a full reshuffle when no round start was marked and the tray is too small", () => {
    const s = new LocalShoe({ decks: 1, seed: 3 });
    s.drawSync(51);
    const out = s.drawSync(4);
    expect(out).toHaveLength(4);
    expect(s.midRoundReshuffle).toBe(true);
  });
});
