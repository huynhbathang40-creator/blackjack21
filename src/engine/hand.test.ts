import { describe, expect, it } from "vitest";
import { cards, type Short } from "../../tests/fixtures/cards";
import { cardPoints, isTenValue, makeCard, rankOf } from "./cards";
import { handValue, isBlackjack, isBusted, isPair } from "./hand";

describe("hand values (edge cases 1-7)", () => {
  it.each<[Short[], number, boolean]>([
    [["A", "6"], 17, true], // 1
    [["A", "6", "9"], 16, false], // 1: ace drops to 1
    [["A", "A"], 12, true], // 2
    [["A", "A", "A"], 13, true],
    [["A", "A", "A", "A"], 14, true],
    [["A", "A", "A", "A", "7"], 21, true],
    [["A", "A", "A", "A", "7", "T"], 21, false],
    [["A", "5", "A", "4"], 21, true], // 3
    [["A", "5", "A", "4", "K"], 21, false],
    [["A", "5", "A", "4", "K", "2"], 23, false],
    [["A", "9", "A"], 21, true], // 4
    [["Q", "K"], 20, false], // 5
    [["J", "A"], 21, true],
    [["5", "6", "K"], 21, false], // 6
    [["T", "6", "T"], 26, false], // 7
    [["A", "A", "9"], 21, true],
  ])("%j totals %i (soft=%s)", (values, total, soft) => {
    expect(handValue(cards(...values))).toEqual({ total, soft });
  });

  it("counts code 0H (value '10') as 10, never 0 (edge case 5)", () => {
    const ten = makeCard("10", "HEARTS");
    expect(ten.code).toBe("0H");
    expect(handValue([ten, makeCard("5")]).total).toBe(15);
    expect(rankOf(ten)).toBe("10");
    expect(isTenValue(ten)).toBe(true);
  });

  it("maps every face card to rank 10 and the ace to 11 points", () => {
    expect(cards("J", "Q", "K", "10").map(rankOf)).toEqual(["10", "10", "10", "10"]);
    expect(cardPoints("A")).toBe(11);
    expect(cardPoints("7")).toBe(7);
  });

  it("detects busts", () => {
    expect(isBusted(cards("T", "6", "T"))).toBe(true);
    expect(isBusted(cards("A", "A", "K", "9"))).toBe(false);
  });
});

describe("blackjack and pairs", () => {
  it("J,A is blackjack (edge case 5)", () => {
    expect(isBlackjack(cards("J", "A"), false)).toBe(true);
    expect(isBlackjack(cards("A", "10"), false)).toBe(true);
  });

  it("A,K after a split is 21, not blackjack (edge case 29)", () => {
    expect(isBlackjack(cards("A", "K"), true)).toBe(false);
  });

  it("a three-card 21 is not blackjack (edge cases 4, 6)", () => {
    expect(isBlackjack(cards("A", "9", "A"), false)).toBe(false);
    expect(isBlackjack(cards("5", "6", "K"), false)).toBe(false);
  });

  it.each<[Short[], boolean]>([
    [["8", "8"], true],
    [["K", "Q"], true], // edge case 34: ten-values pair by value
    [["10", "J"], true],
    [["A", "A"], true],
    [["9", "8"], false],
    [["8", "8", "8"], false],
  ])("isPair(%j) = %s", (values, expected) => {
    expect(isPair(cards(...values))).toBe(expected);
  });
});
