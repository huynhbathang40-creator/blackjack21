import { describe, expect, it } from "vitest";
import { cards, Table, type Short } from "../../tests/fixtures/cards";
import { dealerShouldHit } from "./dealer";
import { handValue } from "./hand";
import { legalActions } from "./legal";
import { roundReducer } from "./reducer";
import { DEFAULT_RULES } from "./rules";
import { initialRoundState } from "./types";
import { visibleCards } from "./visible";

// Card order for every scenario: P1, Dup, P2, Dhole, then hits (edge-cases.md).
const table = (c: Short[], opts: Omit<ConstructorParameters<typeof Table>[0], "cards"> = {}) =>
  new Table({ cards: c, ...opts }).deal();

describe("transitions and guards", () => {
  it("DEAL moves to dealing with a 4-card pendingDraw and deducts the bet", () => {
    const s = roundReducer(initialRoundState(DEFAULT_RULES, 100, 10), { type: "DEAL" });
    expect(s.phase).toBe("dealing");
    expect(s.pendingDraw).toEqual({ count: 4, target: "initial" });
    expect(s.bankroll).toBe(90);
    expect(s.roundNumber).toBe(1);
    expect(legalActions(s)).toEqual([]);
  });

  it("rejects events not in legalActions with lastError and no other change", () => {
    const s0 = initialRoundState(DEFAULT_RULES, 100, 10);
    const s1 = roundReducer(s0, { type: "HIT" });
    expect(s1.lastError?.event).toBe("HIT");
    expect({ ...s1, lastError: null }).toEqual(s0);
  });

  it("clears lastError on the next accepted event", () => {
    const s1 = roundReducer(initialRoundState(DEFAULT_RULES, 100, 10), { type: "HIT" });
    expect(roundReducer(s1, { type: "DEAL" }).lastError).toBeNull();
  });

  it("rejects CARDS_DRAWN with the wrong count or when nothing is pending", () => {
    const s = roundReducer(initialRoundState(DEFAULT_RULES, 100, 10), { type: "DEAL" });
    expect(roundReducer(s, { type: "CARDS_DRAWN", cards: cards("2") }).lastError?.event).toBe("CARDS_DRAWN");
    const idle = initialRoundState(DEFAULT_RULES, 100, 10);
    expect(roundReducer(idle, { type: "CARDS_DRAWN", cards: cards("2") }).lastError?.reason).toMatch(/No draw/);
  });

  it("DEAL is not legal when the bet exceeds the bankroll (US-08)", () => {
    expect(legalActions(initialRoundState(DEFAULT_RULES, 5, 10))).not.toContain("DEAL");
  });

  it("PLACE_BET accepts whole units up to the bankroll only", () => {
    const s = initialRoundState(DEFAULT_RULES, 50, 10);
    expect(roundReducer(s, { type: "PLACE_BET", amount: 25 }).bet).toBe(25);
    expect(roundReducer(s, { type: "PLACE_BET", amount: 51 }).lastError).not.toBeNull();
    expect(roundReducer(s, { type: "PLACE_BET", amount: 0 }).lastError).not.toBeNull();
    expect(roundReducer(s, { type: "PLACE_BET", amount: 2.5 }).lastError).not.toBeNull();
  });

  it("rejects bet and rule changes mid-round (edge cases 66, 68)", () => {
    const t = table(["T", "9", "6", "7"]);
    expect(t.state.phase).toBe("playerTurn");
    const s = roundReducer(t.state, { type: "PLACE_BET", amount: 5 });
    expect(s.lastError?.event).toBe("PLACE_BET");
    expect(s.bet).toBe(1);
    expect(roundReducer(t.state, { type: "SET_RULES", rules: { ...DEFAULT_RULES, decks: 2 } }).lastError?.event).toBe("SET_RULES");
  });

  it("NEXT_ROUND returns to betting, clears the table and keeps the bet", () => {
    const t = table(["A", "9", "K", "7"], { bet: 4 });
    const s = roundReducer(t.state, { type: "NEXT_ROUND" });
    expect(s.phase).toBe("betting");
    expect(s.player.hands).toEqual([]);
    expect(s.dealer.cards).toEqual([]);
    expect(s.result).toBeNull();
    expect(s.bet).toBe(4);
  });

  it("SET_RULES applies in betting", () => {
    const s = roundReducer(initialRoundState(DEFAULT_RULES, 100, 1), { type: "SET_RULES", rules: { ...DEFAULT_RULES, dealerHitsSoft17: true } });
    expect(s.rules.dealerHitsSoft17).toBe(true);
  });

  it("visibleCards excludes the hole card until it is revealed (edge case 64)", () => {
    const t = table(["T", "9", "6", "8"]);
    expect(visibleCards(t.state).map((c) => c.value)).toEqual(["10", "6", "9"]);
    t.do("STAND");
    expect(visibleCards(t.state).map((c) => c.value)).toEqual(["10", "6", "9", "8"]);
  });
});

describe("hand values in play (edge cases 1, 4, 6, 7)", () => {
  it("A,6 + 9 is hard 16 and still playing (1)", () => {
    const t = table(["A", "7", "6", "T", "9"]).do("HIT");
    expect(handValue(t.state.player.hands[0]!.cards)).toEqual({ total: 16, soft: false });
    expect(t.state.player.hands[0]!.status).toBe("playing");
  });

  it("A,9 + A is soft 21: stands automatically and pays 1:1 (4)", () => {
    const t = table(["A", "7", "9", "T", "A"]).do("HIT");
    expect(t.state.phase).toBe("roundOver");
    expect(t.state.result!.hands[0]!.outcome).toBe("win");
    expect(t.net).toBe(1);
  });

  it("5,6,K is a hard 21 paying 1:1 (6)", () => {
    expect(table(["5", "9", "6", "8", "K"]).do("HIT").net).toBe(1);
  });

  it("T,6,T busts and loses at once; the dealer does not draw (7, 47)", () => {
    const t = table(["T", "6", "6", "T", "T"]).do("HIT");
    expect(t.state.player.hands[0]!.status).toBe("busted");
    expect(t.net).toBe(-1);
    expect(t.state.dealer.cards).toHaveLength(2);
    expect(t.state.dealer.holeRevealed).toBe(true);
  });
});

describe("blackjack and peek (edge cases 8-16)", () => {
  it("8: A,K vs 9 pays +1.5 at once with no actions", () => {
    const t = table(["A", "9", "K", "7"]);
    expect(t.state.phase).toBe("roundOver");
    expect(t.net).toBe(1.5);
    expect(t.state.player.hands[0]!.status).toBe("blackjack");
    expect(legalActions(t.state)).not.toContain("HIT");
    expect(t.state.dealer.cards).toHaveLength(2); // 48: dealer reveals, does not draw
    expect(t.state.dealer.holeRevealed).toBe(true);
  });

  it("9: A,K vs A (hole K), insurance declined → push", () => {
    const t = table(["A", "A", "K", "K"]);
    expect(t.state.phase).toBe("insurance");
    t.do("DECLINE_INSURANCE");
    expect(t.state.result!.hands[0]!.outcome).toBe("push");
    expect(t.net).toBe(0);
  });

  it("10: A,K vs K (hole A) → push, no insurance prompt", () => {
    const t = table(["A", "K", "K", "A"]);
    expect(t.state.insurance.offered).toBe(false);
    expect(t.state.dealer.peeked).toBe(true);
    expect(t.net).toBe(0);
  });

  it("11: T,9 vs A (hole T), declined → −1 without any player action", () => {
    const t = table(["T", "A", "9", "T"]).do("DECLINE_INSURANCE");
    expect(t.state.phase).toBe("roundOver");
    expect(t.net).toBe(-1);
    expect(t.state.result!.dealerBlackjack).toBe(true);
  });

  it.each<[string, Short[], number]>([
    ["12: 6,5 vs T (hole A)", ["6", "T", "5", "A"], -1],
    ["14: T,6 vs T (hole A): no surrender before the peek", ["T", "T", "6", "A"], -1],
  ])("%s → loses the original bet only", (_n, c, net) => {
    const t = table(c);
    expect(t.state.phase).toBe("roundOver");
    expect(t.net).toBe(net);
  });

  it("13: 8,8 vs A (hole Q) → −1, split never offered", () => {
    const t = table(["8", "A", "8", "Q"]);
    expect(legalActions(t.state)).not.toContain("SPLIT");
    expect(t.do("DECLINE_INSURANCE").net).toBe(-1);
  });

  it("15: T,6 vs T (hole 7): the peek finds nothing, surrender is offered → −0.5", () => {
    const t = table(["T", "T", "6", "7"]);
    expect(t.state.dealer.peeked).toBe(true);
    expect(t.state.dealer.holeRevealed).toBe(false);
    expect(legalActions(t.state)).toContain("SURRENDER");
    expect(t.do("SURRENDER").net).toBe(-0.5);
  });

  it.each<[Short]>([["9"], ["5"]])("16: dealer %s up → no peek and no insurance", (up) => {
    const t = table(["T", up, "7", "T"]);
    expect(t.state.phase).toBe("playerTurn");
    expect(t.state.dealer.peeked).toBe(false);
    expect(t.state.insurance.offered).toBe(false);
  });

  it("without peek, a dealer blackjack takes the full doubled bet (interfaces §3)", () => {
    const t = table(["6", "T", "5", "A", "9"], { rules: { dealerPeek: false, surrender: "none" } });
    expect(t.state.phase).toBe("playerTurn");
    t.do("DOUBLE");
    expect(t.state.result!.dealerBlackjack).toBe(true);
    expect(t.net).toBe(-2);
  });
});

describe("insurance (edge cases 17-20)", () => {
  it("17: T,9 bet 2 vs A (hole T), insured 1 → main −2, insurance +2, net 0", () => {
    const t = table(["T", "A", "9", "T"], { bet: 2, bankroll: 100 }).do("TAKE_INSURANCE");
    expect(t.state.result!.insurance).toEqual({ bet: 1, net: 2 });
    expect(t.net).toBe(0);
    expect(t.state.bankroll).toBe(100);
  });

  it("18: hole 7 → insurance −1, play continues; 19 vs 18 → net +1", () => {
    const t = table(["T", "A", "9", "7"], { bet: 2, bankroll: 100 }).do("TAKE_INSURANCE");
    expect(t.state.phase).toBe("playerTurn");
    expect(t.state.bankroll).toBe(97);
    t.do("STAND");
    expect(t.state.result!.insurance).toEqual({ bet: 1, net: -1 });
    expect(t.net).toBe(1);
    expect(t.state.bankroll).toBe(101);
  });

  it("19: the insurance stake is exactly half the bet and needs the units", () => {
    const t = table(["T", "A", "9", "7"], { bet: 10, bankroll: 14 });
    expect(t.state.bankroll).toBe(4);
    expect(legalActions(t.state)).not.toContain("TAKE_INSURANCE");
    expect(roundReducer(t.state, { type: "TAKE_INSURANCE" }).lastError).not.toBeNull();
  });

  it.each<[Short, number]>([
    ["T", 1],
    ["6", 1],
  ])("20: even money on A,K vs A (hole %s) pays +1 either way", (hole, net) => {
    const c: Short[] = ["A", "A", "K", hole];
    const t = table(c).do("TAKE_INSURANCE");
    expect(t.state.phase).toBe("roundOver");
    expect(t.net).toBe(net);
  });
});

describe("double (edge cases 22, 23, 26)", () => {
  it.each<[string, Short[], number]>([
    ["win", ["6", "6", "5", "T", "9", "T"], 2], // 20 vs 16 + T = bust
    ["loss", ["6", "6", "5", "T", "2", "4"], -2], // 13 vs 20
    ["push", ["6", "6", "5", "T", "9", "4"], 0], // 20 vs 20
  ])("22: 6,5 vs 6 doubles for one card (%s)", (_n, c, net) => {
    const t = table(c).do("DOUBLE");
    const h = t.state.player.hands[0]!;
    expect(h.cards).toHaveLength(3);
    expect(h.bet).toBe(2);
    expect(h.doubled).toBe(true);
    expect(t.net).toBe(net);
  });

  it("23: no double on a three-card 11", () => {
    const t = table(["2", "9", "3", "7", "6"]).do("HIT");
    expect(handValue(t.state.player.hands[0]!.cards).total).toBe(11);
    expect(legalActions(t.state)).not.toContain("DOUBLE");
  });

  it("26: double then bust (T,2 + K) → −2 at once", () => {
    const t = table(["T", "9", "2", "8", "K"]).do("DOUBLE");
    expect(t.state.player.hands[0]!.status).toBe("busted");
    expect(t.state.player.hands[0]!.doubled).toBe(true);
    expect(t.net).toBe(-2);
    expect(t.state.dealer.cards).toHaveLength(2);
  });

  it.each<["9-11" | "10-11", Short[], boolean]>([
    ["9-11", ["5", "6", "4", "T"], true],
    ["9-11", ["5", "6", "3", "T"], false],
    ["10-11", ["5", "6", "4", "T"], false],
    ["10-11", ["5", "6", "6", "T"], true],
  ])("doubleAllowed %s on %j → %s", (rule, c, allowed) => {
    const t = table(c, { rules: { doubleAllowed: rule } });
    expect(legalActions(t.state).includes("DOUBLE")).toBe(allowed);
  });

  it("double and split need the units (US-02)", () => {
    const t = table(["8", "6", "8", "T"], { bet: 10, bankroll: 15 });
    expect(legalActions(t.state)).not.toContain("DOUBLE");
    expect(legalActions(t.state)).not.toContain("SPLIT");
  });
});

describe("split (edge cases 27-36)", () => {
  it("27: 8,8 vs T → two hands of bet 1, each with a second card, played left to right", () => {
    const t = table(["8", "T", "8", "7", "3", "2"], { bankroll: 100 }).do("SPLIT");
    const [h0, h1] = t.state.player.hands;
    expect(t.state.player.hands).toHaveLength(2);
    expect(h0!.cards.map((c) => c.value)).toEqual(["8", "3"]);
    expect(h1!.cards.map((c) => c.value)).toEqual(["8", "2"]);
    expect([h0!.bet, h1!.bet]).toEqual([1, 1]);
    expect(h0!.id).not.toBe(h1!.id);
    expect(t.state.player.activeHandIndex).toBe(0);
    expect(t.state.bankroll).toBe(98);
    t.do("STAND");
    expect(t.state.player.activeHandIndex).toBe(1);
    t.do("STAND");
    expect(t.net).toBe(-2);
  });

  it("28-29: split aces get one card each, stand, and 21s pay 1:1 (+2 total, not +3)", () => {
    const t = table(["A", "T", "A", "K", "K", "K"]).do("SPLIT");
    expect(t.state.player.hands.every((h) => h.status === "stood" && h.cards.length === 2 && h.splitAces)).toBe(true);
    expect(t.state.result!.hands.map((h) => h.outcome)).toEqual(["win", "win"]);
    expect(t.net).toBe(2);
  });

  it("30: split aces receiving an ace cannot re-split (no RSA) and stand on soft 12", () => {
    const t = new Table({ cards: ["A", "6", "A", "T", "A", "K", "5"] }).deal().do("SPLIT");
    expect(t.state.phase === "playerTurn" && legalActions(t.state).includes("SPLIT")).toBe(false);
    const h0 = t.state.player.hands[0]!;
    expect(handValue(h0.cards)).toEqual({ total: 12, soft: true });
    expect(h0.status).toBe("stood");
  });

  it("31: 21 after splitting 8s pays 1:1 and pushes a dealer three-card 21", () => {
    const win = table(["8", "T", "8", "7", "3", "T", "T"]).do("SPLIT", "HIT");
    expect(win.state.player.hands[0]!.status).toBe("stood"); // 8,3,T = 21 auto-stands
    win.do("STAND");
    expect(win.state.result!.hands.map((h) => h.net)).toEqual([1, 1]);

    const push = table(["8", "6", "8", "5", "3", "T", "T", "4", "6"]).do("SPLIT", "HIT", "STAND");
    expect(push.state.result!.dealerTotal).toBe(21);
    expect(push.state.result!.hands.map((h) => h.outcome)).toEqual(["push", "loss"]);
  });

  it("32: re-split up to 4 hands; a 4th pair is not splittable", () => {
    const t = table(["8", "T", "8", "7", "8", "2", "8", "3", "8", "4"], { bankroll: 100 })
      .do("SPLIT", "SPLIT", "SPLIT");
    expect(t.state.player.hands).toHaveLength(4);
    expect(t.state.player.hands[0]!.cards.map((c) => c.value)).toEqual(["8", "8"]);
    expect(legalActions(t.state)).not.toContain("SPLIT");
    expect(new Set(t.state.player.hands.map((h) => h.id)).size).toBe(4);
  });

  it("33: DAS on → double offered after split; DAS off → not", () => {
    const das = table(["9", "6", "9", "T", "2", "5"]).do("SPLIT");
    expect(legalActions(das.state)).toContain("DOUBLE");
    const noDas = table(["9", "6", "9", "T", "2", "5"], { rules: { doubleAfterSplit: false } }).do("SPLIT");
    expect(legalActions(noDas.state)).not.toContain("DOUBLE");
  });

  it("34: K,Q is a pair and may be split manually", () => {
    expect(legalActions(table(["K", "6", "Q", "T"]).state)).toContain("SPLIT");
  });

  it("35: a busted split hand loses even though the dealer busts later", () => {
    const t = table(["8", "6", "8", "T", "T", "5", "T", "T"]).do("SPLIT", "STAND", "HIT");
    expect(t.state.player.hands[1]!.status).toBe("busted");
    expect(t.state.dealer.cards).toHaveLength(3); // dealer still drew for the live hand
    expect(t.state.result!.dealerBusted).toBe(true);
    expect(t.state.result!.hands.map((h) => h.net)).toEqual([1, -1]);
    expect(t.net).toBe(0);
  });

  it("36: no surrender on any hand after a split", () => {
    const t = table(["8", "T", "8", "7", "8", "8"]).do("SPLIT");
    expect(legalActions(t.state)).not.toContain("SURRENDER");
  });

  it("maxHands 1 disables splitting", () => {
    expect(legalActions(table(["8", "T", "8", "7"], { rules: { maxHands: 1 } }).state)).not.toContain("SPLIT");
  });
});

describe("surrender (edge cases 37, 40, 41, 47)", () => {
  it("37: T,6 vs 9 surrender → −0.5; dealer reveals and draws nothing", () => {
    const t = table(["T", "9", "6", "7"], { bankroll: 10 }).do("SURRENDER");
    expect(t.net).toBe(-0.5);
    expect(t.state.bankroll).toBe(9.5);
    expect(t.state.result!.hands[0]!.outcome).toBe("surrender");
    expect(t.state.dealer.cards).toHaveLength(2);
    expect(t.state.dealer.holeRevealed).toBe(true);
  });

  it("40: surrender disappears after a hit", () => {
    const t = table(["4", "T", "2", "7", "T"]).do("HIT");
    expect(legalActions(t.state)).not.toContain("SURRENDER");
  });

  it("41: surrender off → not offered", () => {
    expect(legalActions(table(["T", "T", "6", "7"], { rules: { surrender: "none" } }).state)).not.toContain("SURRENDER");
  });
});

describe("dealer play (edge cases 43-46)", () => {
  const S17 = DEFAULT_RULES;
  const H17 = { ...DEFAULT_RULES, dealerHitsSoft17: true };
  it.each<[Short[], boolean, boolean]>([
    [["A", "6"], false, true], // 43, 44
    [["A", "6", "5"], true, true], // 44: hard 12
    [["A", "6", "4"], false, false], // 44: soft 21
    [["A", "7"], false, false], // 45
    [["T", "6", "A"], false, false], // 45: hard 17
    [["A", "A", "4"], true, true], // 46: soft 16
    [["A", "A", "4", "A"], false, true], // 46: soft 17
    [["T", "6"], true, true],
  ])("dealer %j: S17 hits=%s, H17 hits=%s", (c, s17, h17) => {
    expect(dealerShouldHit(cards(...c), S17)).toBe(s17);
    expect(dealerShouldHit(cards(...c), H17)).toBe(h17);
  });

  it("H17: dealer A,6 draws in play; S17 stands", () => {
    const h17 = table(["T", "6", "8", "A", "4"], { rules: { dealerHitsSoft17: true } }).do("STAND");
    expect(h17.state.dealer.cards).toHaveLength(3);
    expect(h17.state.result!.dealerTotal).toBe(21);
    const s17 = table(["T", "6", "8", "A"]).do("STAND");
    expect(s17.state.dealer.cards).toHaveLength(2);
    expect(s17.net).toBe(1); // 18 vs 17
  });
});

describe("payout variants (edge cases 49, 50)", () => {
  it("49: 6:5 blackjack, bet 5 → +6; bet 1 → +1.2", () => {
    expect(table(["A", "9", "K", "7"], { bet: 5, rules: { blackjackPayout: 1.2 } }).net).toBe(6);
    expect(table(["A", "9", "K", "7"], { bet: 1, rules: { blackjackPayout: 1.2 } }).net).toBeCloseTo(1.2, 10);
  });

  it("50: 6:5 blackjack vs dealer blackjack → push", () => {
    expect(table(["A", "K", "K", "A"], { rules: { blackjackPayout: 1.2 } }).net).toBe(0);
  });

  it("US-01: 3:2 pays 15 on a 10-unit blackjack and the bankroll moves by the net", () => {
    const t = table(["A", "9", "K", "7"], { bet: 10, bankroll: 1000 });
    expect(t.net).toBe(15);
    expect(t.state.bankroll).toBe(1015);
  });
});
