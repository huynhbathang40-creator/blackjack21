import { describe, expect, it } from "vitest";
import hiLoJson from "../data/counting/hi-lo.json";
import { cards } from "../../tests/fixtures/cards";
import { makeCard, SUITS, VALUES } from "../engine/cards";
import { betForTrueCount } from "./betRamp";
import { createCounter, runningCountOf, tagOf, trueCount } from "./counter";
import { DEFAULT_RAMP, HI_LO, HI_LO_INSURANCE_INDEX, loadBetRamp, loadCountingSystem } from "./systems";

describe("Hi-Lo tags and running count (edge case 61)", () => {
  it("tags 2-6 +1, 7-9 0, tens and aces −1 (US-06)", () => {
    expect(cards("2", "3", "4", "5", "6").map((c) => tagOf(c, HI_LO))).toEqual([1, 1, 1, 1, 1]);
    expect(cards("7", "8", "9").map((c) => tagOf(c, HI_LO))).toEqual([0, 0, 0]);
    expect(cards("10", "J", "Q", "K", "A").map((c) => tagOf(c, HI_LO))).toEqual([-1, -1, -1, -1, -1]);
  });

  it("2,6,K,A,7 → RC 0", () => {
    expect(runningCountOf(cards("2", "6", "K", "A", "7"), HI_LO)).toBe(0);
  });

  it("a full 6-deck shoe dealt to the end → RC 0; 120 cards each at +1 and −1", () => {
    const all = Array.from({ length: 6 }, () => SUITS.flatMap((s) => VALUES.map((v) => makeCard(v, s)))).flat();
    expect(all).toHaveLength(312);
    expect(runningCountOf(all, HI_LO)).toBe(0);
    expect(all.filter((c) => tagOf(c, HI_LO) === 1)).toHaveLength(120);
    expect(all.filter((c) => tagOf(c, HI_LO) === -1)).toHaveLength(120);
  });

  it("counter observes, resets to the initial RC, and computes TC", () => {
    const k = createCounter(HI_LO, 6);
    k.observeAll(cards("2", "3", "4", "5", "6", "2"));
    expect(k.runningCount).toBe(6);
    expect(k.trueCount(156)).toBe(2);
    k.reset(6);
    expect(k.runningCount).toBe(0);
  });

  it("loads Sully's JSON (balanced, initial RC 0, divisor clamp 0.5)", () => {
    const sys = loadCountingSystem(hiLoJson);
    expect(sys.balanced).toBe(true);
    expect(sys.initialRunningCount(6)).toBe(0);
    expect(sys.minDecksRemaining).toBe(0.5);
    expect(() => loadCountingSystem({ id: "x", tags: { "2": 1 } })).toThrow(/missing tag/);
  });
});

describe("true count (edge cases 61, 62, 65)", () => {
  it.each([
    [6, 156, 2], // 61: 6 / 3
    [-1, 156, -1], // 62: −0.33 floors to −1
    [5, 260, 1], // 62: exactly 1.0
    [11, 260, 2], // 62: 2.2
    [2.9 * 3, 156, 2], // +2.9 → 2
  ])("RC %d with %d cards left → TC %d (floor)", (rc, remaining, tc) => {
    expect(trueCount(rc, remaining)).toBe(tc);
  });

  it("65: 10 cards left → divisor clamped to 0.5 deck", () => {
    expect(trueCount(3, 10, "exact")).toBe(6);
    expect(trueCount(3, 10)).toBe(6);
    expect(Number.isFinite(trueCount(3, 0))).toBe(true);
  });

  it("exact and halfDeck rounding", () => {
    expect(trueCount(-1, 156, "exact")).toBeCloseTo(-1 / 3, 10);
    expect(trueCount(7, 170, "halfDeck")).toBe(2); // 3.27 decks → 3.5 → 2.0
  });
});

describe("bet ramp (edge case 63)", () => {
  it("is loaded from hi-lo.json as 1 / 2:2 / 3:4 / 4:6 / 5:8", () => {
    expect(DEFAULT_RAMP).toEqual({ base: 1, steps: [{ tc: 2, units: 2 }, { tc: 3, units: 4 }, { tc: 4, units: 6 }, { tc: 5, units: 8 }] });
    expect(loadBetRamp(hiLoJson)).toEqual(DEFAULT_RAMP);
  });

  it.each([
    [-3, 1], [0, 1], [1, 1], [2, 2], [3, 4], [4, 6], [5, 8], [9, 8],
  ])("TC %d → %d units", (tc, units) => {
    expect(betForTrueCount(DEFAULT_RAMP, tc)).toBe(units);
  });

  it("62: RC +5 / 5 decks → 1 unit; RC +11 / 5 decks → 2 units", () => {
    expect(betForTrueCount(DEFAULT_RAMP, trueCount(5, 260))).toBe(1);
    expect(betForTrueCount(DEFAULT_RAMP, trueCount(11, 260))).toBe(2);
  });

  it("insurance index is TC ≥ 3", () => {
    expect(HI_LO_INSURANCE_INDEX).toBe(3);
  });
});
