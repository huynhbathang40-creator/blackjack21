// QA additions (Hawk): edge cases that were PARTIAL in docs/qa/coverage.md, plus spot checks of
// the tricky rules. Kit's scenario tests live in reducer.test.ts; this file only adds to them.
import { describe, expect, it } from "vitest";
import { Table, type Short } from "../../tests/fixtures/cards";
import { handValue } from "./hand";
import { legalActions } from "./legal";
import { roundReducer } from "./reducer";
import { DEFAULT_RULES } from "./rules";

// Card order: P1, Dup, P2, Dhole, then hits (edge-cases.md).
const table = (c: Short[], opts: Omit<ConstructorParameters<typeof Table>[0], "cards"> = {}) =>
  new Table({ cards: c, ...opts }).deal();

describe("hand values in play (edge case 2)", () => {
  it("A,A,A,A,7 is soft 21 and stands automatically; one more ten would be hard 21", () => {
    // P: A,A vs 9 (hole 8); hits A, A, 7. Dealer 17 stands.
    const t = table(["A", "9", "A", "8", "A", "A", "7"]).do("HIT", "HIT");
    expect(handValue(t.state.player.hands[0]!.cards)).toEqual({ total: 14, soft: true });
    expect(t.state.player.hands[0]!.status).toBe("playing");
    t.do("HIT");
    expect(handValue(t.state.player.hands[0]!.cards)).toEqual({ total: 21, soft: true });
    expect(t.state.player.hands[0]!.status).toBe("stood");
    expect(t.state.phase).toBe("roundOver");
    expect(t.net).toBe(1);
  });
});

describe("insurance stake (edge case 19)", () => {
  it("the stake is always exactly half the main bet; there is no way to stake more", () => {
    const t = table(["T", "A", "9", "7"], { bet: 10, bankroll: 100 }).do("TAKE_INSURANCE");
    expect(t.state.insurance).toEqual({ offered: true, taken: true, bet: 5 });
    expect(t.state.bankroll).toBe(85);
  });

  it("insurance is affordable at exactly bet / 2 left in the bankroll", () => {
    const t = table(["T", "A", "9", "7"], { bet: 10, bankroll: 15 });
    expect(t.state.bankroll).toBe(5);
    expect(legalActions(t.state)).toContain("TAKE_INSURANCE");
  });

  it("insurance is not offered when rules.insurance is off; the dealer still peeks", () => {
    const t = table(["T", "A", "9", "K"], { rules: { insurance: false } });
    expect(t.state.insurance.offered).toBe(false);
    expect(t.state.dealer.peeked).toBe(true);
    expect(t.net).toBe(-1);
  });

  it("insurance taken, dealer has no blackjack, main hand loses: −1 main −0.5 insurance", () => {
    const t = table(["T", "A", "6", "8"], { bet: 1, bankroll: 100 }).do("TAKE_INSURANCE", "STAND");
    expect(t.state.result!.insurance).toEqual({ bet: 0.5, net: -0.5 });
    expect(t.net).toBe(-1.5);
    expect(t.state.bankroll).toBe(98.5);
  });
});

describe("surrender is only the first decision (spot check)", () => {
  it("still offered after declining insurance (insurance is not a playing decision)", () => {
    const t = table(["T", "A", "6", "7"]).do("DECLINE_INSURANCE");
    expect(t.state.dealer.peeked).toBe(true);
    expect(legalActions(t.state)).toContain("SURRENDER");
  });

  it("the reducer rejects SURRENDER after a hit, not just the button list", () => {
    const t = table(["4", "T", "2", "7", "5"]).do("HIT");
    const s = roundReducer(t.state, { type: "SURRENDER" });
    expect(s.lastError?.event).toBe("SURRENDER");
    expect(s.player.hands[0]!.status).toBe("playing");
  });

  it("the reducer rejects SURRENDER on a split hand", () => {
    const t = table(["8", "T", "8", "7", "8", "2"]).do("SPLIT");
    expect(roundReducer(t.state, { type: "SURRENDER" }).lastError?.event).toBe("SURRENDER");
  });

  it("surrender returns half the bet: −5 on a 10-unit bet (US-03)", () => {
    const t = table(["T", "T", "6", "7"], { bet: 10, bankroll: 100 }).do("SURRENDER");
    expect(t.net).toBe(-5);
    expect(t.state.bankroll).toBe(95);
  });
});

describe("double and split affordability (spot check, US-02)", () => {
  it("double is allowed with exactly one more bet left", () => {
    const t = table(["6", "6", "5", "T"], { bet: 10, bankroll: 20 });
    expect(t.state.bankroll).toBe(10);
    expect(legalActions(t.state)).toContain("DOUBLE");
  });

  it("split is allowed with exactly one more bet left; then double after split is not", () => {
    const t = table(["9", "6", "9", "T", "2", "5"], { bet: 10, bankroll: 20 });
    expect(legalActions(t.state)).toContain("SPLIT");
    t.do("SPLIT");
    expect(t.state.bankroll).toBe(0);
    expect(handValue(t.state.player.hands[0]!.cards).total).toBe(11);
    expect(legalActions(t.state)).not.toContain("DOUBLE");
    expect(roundReducer(t.state, { type: "DOUBLE" }).lastError?.event).toBe("DOUBLE");
  });

  it("re-split needs another bet: 8,8 re-paired with no units left is not splittable", () => {
    const t = table(["8", "T", "8", "7", "8", "2"], { bet: 10, bankroll: 20 }).do("SPLIT");
    expect(t.state.player.hands[0]!.cards.map((c) => c.value)).toEqual(["8", "8"]);
    expect(legalActions(t.state)).not.toContain("SPLIT");
  });

  it("the bankroll never goes negative and returns stakes correctly after split + double", () => {
    // 9,9 vs 6 (hole T): split, hand 1 9,2 doubles + 9 = 20, hand 2 9,5 stands 14. Dealer 16 + T busts.
    const t = table(["9", "6", "9", "T", "2", "5", "9", "T"], { bet: 10, bankroll: 40 }).do("SPLIT", "DOUBLE", "STAND");
    expect(t.state.result!.dealerBusted).toBe(true);
    expect(t.state.result!.hands.map((h) => h.net)).toEqual([20, 10]);
    expect(t.state.result!.totalWagered).toBe(30);
    expect(t.state.bankroll).toBe(70);
  });
});

describe("21 after a split is never blackjack (spot check, edge cases 29, 31)", () => {
  it("split K,Q and draw an ace: 21 pays 1:1 and auto-stands", () => {
    // K,Q vs 7 (hole T); split; hand 1 gets A → 21; hand 2 gets 9 → 19, stands. Dealer 17.
    const t = table(["K", "7", "Q", "T", "A", "9"]).do("SPLIT");
    expect(t.state.player.hands[0]!.status).toBe("stood");
    expect(t.state.player.activeHandIndex).toBe(1);
    t.do("STAND");
    expect(t.state.result!.hands.map((h) => [h.outcome, h.net])).toEqual([["win", 1], ["win", 1]]);
  });

  it("split-ace 21 pushes against a dealer three-card 21", () => {
    // A,A vs 6 (hole 5); split hands get K and K; dealer 11 + T = 21.
    const t = table(["A", "6", "A", "5", "K", "K", "T"]).do("SPLIT");
    expect(t.state.result!.dealerTotal).toBe(21);
    expect(t.state.result!.hands.map((h) => h.outcome)).toEqual(["push", "push"]);
  });

  it("split aces get exactly one card each even on a low soft total, then the dealer plays", () => {
    // A,5 (soft 16) and A,6 (soft 17) would normally be hit/doubled; split aces stand at once.
    const t = table(["A", "T", "A", "7", "5", "6"]).do("SPLIT");
    expect(t.state.player.hands.map((h) => h.cards.length)).toEqual([2, 2]);
    expect(t.state.phase).toBe("roundOver");
  });
});

describe("dealer peek and reveal (spot check, edge cases 8-16, 47, 48)", () => {
  it("ten up, no blackjack: the dealer peeks but the hole stays hidden until the dealer turn", () => {
    const t = table(["T", "K", "8", "9"]);
    expect(t.state.dealer).toMatchObject({ peeked: true, holeRevealed: false });
    t.do("STAND");
    expect(t.state.dealer.holeRevealed).toBe(true);
    expect(t.net).toBe(-1);
  });

  it("ace up with insurance off: peek happens straight after the deal", () => {
    const t = table(["T", "A", "8", "9"], { rules: { insurance: false } });
    expect(t.state.phase).toBe("playerTurn");
    expect(t.state.dealer).toMatchObject({ peeked: true, holeRevealed: false });
  });

  it("47: every split hand busts → hole revealed, dealer draws nothing", () => {
    // 8,8 vs 6 (hole T): split → 8,6 and 8,T; hit T → 24; hit T → 28.
    const t = table(["8", "6", "8", "T", "6", "T", "T", "T"]).do("SPLIT", "HIT", "HIT");
    expect(t.state.player.hands.map((h) => h.status)).toEqual(["busted", "busted"]);
    expect(t.state.dealer.cards).toHaveLength(2);
    expect(t.state.dealer.holeRevealed).toBe(true);
    expect(t.net).toBe(-2);
  });

  it("47: doubled hand that busts → dealer draws nothing", () => {
    const t = table(["T", "5", "2", "T", "K"]).do("DOUBLE");
    expect(t.state.dealer.cards).toHaveLength(2);
  });
});

describe("rule changes apply from the next round (edge case 68, core part)", () => {
  it("a round dealt under S17 plays S17 even if H17 is requested mid-round; H17 applies next round", () => {
    // Round 1: T,8 vs A,6 → S17 dealer stands on soft 17.
    const t = new Table({ cards: ["T", "6", "8", "A", "T", "6", "8", "A", "4"], bankroll: 100 }).deal();
    const rejected = roundReducer(t.state, { type: "SET_RULES", rules: { ...DEFAULT_RULES, dealerHitsSoft17: true } });
    expect(rejected.lastError?.event).toBe("SET_RULES");
    t.do("STAND");
    expect(t.state.dealer.cards).toHaveLength(2);
    expect(t.net).toBe(1);

    // SET_RULES is also refused on the result screen: the UI must queue it until NEXT_ROUND.
    expect(roundReducer(t.state, { type: "SET_RULES", rules: DEFAULT_RULES }).lastError?.event).toBe("SET_RULES");

    t.dispatch({ type: "NEXT_ROUND" });
    t.dispatch({ type: "SET_RULES", rules: { ...DEFAULT_RULES, dealerHitsSoft17: true } });
    expect(t.state.lastError).toBeNull();
    t.deal().do("STAND");
    expect(t.state.dealer.cards).toHaveLength(3); // H17: hits soft 17 → 21
    expect(t.net).toBe(-1);
  });
});

describe("known defects (tracked; flip to a normal `it` when fixed)", () => {
  // BUG-003: split-ace hands are forced to "stood" as soon as their second card lands, so a
  // re-split is never offered even with resplitAces on. RSA is not in the draft UI (rules-spec §6),
  // but RulesConfig accepts it and the simulator would silently ignore it.
  it.fails("BUG-003: resplitAces on → A,A,A lets the first split hand re-split", () => {
    const t = table(["A", "6", "A", "T", "A", "5"], { rules: { resplitAces: true } }).do("SPLIT");
    expect(t.state.player.hands[0]!.cards.map((c) => c.value)).toEqual(["ACE", "ACE"]);
    expect(legalActions(t.state)).toContain("SPLIT");
  });
});
