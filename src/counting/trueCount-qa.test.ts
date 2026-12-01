// QA (Hawk): true-count floor and divisor clamp on the negative side and with half-deck rounding
// (edge cases 62, 65), and running-count bookkeeping across resets.
import { describe, expect, it } from "vitest";
import { cards } from "../../tests/fixtures/cards";
import { betForTrueCount } from "./betRamp";
import { createCounter, trueCount } from "./counter";
import { DEFAULT_RAMP, HI_LO } from "./systems";

describe("true count floor and clamp", () => {
  it.each<[number, number, "floor" | "exact" | "halfDeck", number]>([
    [-3, 10, "floor", -6], // 65: clamp works for negative counts too (−3 / 0.5)
    [-3, 10, "exact", -6],
    [3, 10, "halfDeck", 6], // 10 cards → 0.19 decks → rounds to 0 → clamped to 0.5
    [3, 20, "halfDeck", 6], // 0.38 decks → 0.5
    [-1, 52, "floor", -1],
    [-5, 260, "floor", -1], // exactly −1.0 stays −1 (no float drift to −2)
    [-6, 260, "floor", -2], // −1.2 floors to −2, not −1 (floor, not truncate)
    [0, 0, "floor", 0], // empty shoe: finite
    [1, 26, "floor", 2], // exactly half a deck left: no clamp needed
  ])("RC %d with %d cards left (%s) → TC %d", (rc, remaining, rounding, tc) => {
    expect(trueCount(rc, remaining, rounding)).toBe(tc);
  });

  it("always returns a finite number", () => {
    for (const rem of [0, 1, 5, 25, 26, 27, 51, 52, 312]) {
      for (const rc of [-40, -1, 0, 1, 40]) {
        for (const r of ["floor", "exact", "halfDeck"] as const) expect(Number.isFinite(trueCount(rc, rem, r))).toBe(true);
      }
    }
  });

  it("floored TC drives the ramp: TC +1.99 bets 1 unit, −0.01 bets 1 unit", () => {
    expect(trueCount(199, 5200)).toBe(1);
    expect(betForTrueCount(DEFAULT_RAMP, trueCount(199, 5200))).toBe(1);
    expect(betForTrueCount(DEFAULT_RAMP, trueCount(-1, 5200))).toBe(1);
  });
});

describe("counter bookkeeping", () => {
  it("observeAll equals observing one by one; reset returns to 0 for a balanced system", () => {
    const a = createCounter(HI_LO, 6);
    const b = createCounter(HI_LO, 6);
    const seq = cards("2", "K", "5", "A", "7", "6", "Q", "3");
    a.observeAll(seq);
    seq.forEach((c) => b.observe(c));
    expect(a.runningCount).toBe(b.runningCount);
    expect(a.runningCount).toBe(1);
    a.reset(1);
    expect(a.runningCount).toBe(0);
  });

  it("the counter TC uses the system's 0.5-deck clamp", () => {
    const k = createCounter(HI_LO, 1);
    k.observeAll(cards("2", "3", "4"));
    expect(k.trueCount(5)).toBe(6);
  });
});
