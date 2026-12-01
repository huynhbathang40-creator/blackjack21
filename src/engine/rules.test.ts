import { describe, expect, it } from "vitest";
import { cutCardPosition, needsReshuffle } from "./cutCard";
import { DEFAULT_RULES, normalizeRules, validateRules } from "./rules";

describe("rules config", () => {
  it("defaults match rules-spec §1", () => {
    expect(DEFAULT_RULES).toEqual({
      decks: 6, dealerHitsSoft17: false, blackjackPayout: 1.5, doubleAllowed: "any2",
      doubleAfterSplit: true, maxHands: 4, resplitAces: false, hitSplitAces: false,
      surrender: "late", insurance: true, dealerPeek: true, penetration: 0.75,
    });
  });

  it.each([
    [{ decks: 0 }, "decks"],
    [{ decks: 9 }, "decks"],
    [{ decks: 2.5 }, "decks"],
    [{ blackjackPayout: 1.3 }, "blackjackPayout"],
    [{ penetration: 0.99 }, "penetration"],
  ])("rejects %j (edge case 67)", (input, field) => {
    expect(validateRules(input).join(" ")).toContain(field);
  });

  it("accepts valid settings", () => {
    expect(validateRules({ decks: 1, blackjackPayout: 1.2, penetration: 0.5 })).toEqual([]);
    expect(validateRules(DEFAULT_RULES)).toEqual([]);
  });

  it("normalizeRules clamps ranges and falls back on bad enums", () => {
    const r = normalizeRules({ decks: 12, penetration: 0.2, blackjackPayout: 1.3, maxHands: 9 });
    expect(r.decks).toBe(8);
    expect(r.penetration).toBe(0.5);
    expect(r.blackjackPayout).toBe(1.5);
    expect(r.maxHands).toBe(4);
  });

  it("normalizeRules forces surrender off without peek", () => {
    expect(normalizeRules({ dealerPeek: false, surrender: "late" }).surrender).toBe("none");
  });
});

describe("cut card (edge cases 58-59)", () => {
  it("6 decks at 0.75 cuts at 234 cards dealt", () => {
    expect(cutCardPosition(312, 0.75)).toBe(234);
    expect(needsReshuffle(312 - 233, 312, 0.75)).toBe(false); // 233 dealt: play on
    expect(needsReshuffle(312 - 234, 312, 0.75)).toBe(true); // exactly 234: reshuffle first
  });

  it("rounds the cut position up (1 deck at 0.9 → 47)", () => {
    expect(cutCardPosition(52, 0.9)).toBe(47);
  });

  it("is not pushed a card late by float noise", () => {
    expect(cutCardPosition(100, 0.7)).toBe(70);
  });
});

describe("resplitAces (BUG-003: not built in the draft)", () => {
  it("normalizeRules forces resplitAces off", () => {
    expect(normalizeRules({ resplitAces: true }).resplitAces).toBe(false);
  });
  it("validateRules rejects resplitAces: true", () => {
    expect(validateRules({ resplitAces: true })).toContain("resplitAces is not supported in this draft");
    expect(validateRules({ resplitAces: false })).toEqual([]);
  });
});
