// QA (Hawk): seeded random play through the real reducer under many rule variants. Every event is
// legal-by-construction (picked from legalActions), the state is deep-frozen before each call (the
// reducer must never mutate its input), and table invariants are checked after every transition.
import { describe, expect, it } from "vitest";
import { LocalShoe } from "../shoe/LocalShoe";
import { mulberry32 } from "../shoe/rng";
import { isAce, isTenValue } from "../engine/cards";
import { needsReshuffle } from "../engine/cutCard";
import { dealerShouldHit } from "../engine/dealer";
import { handValue, isBlackjack } from "../engine/hand";
import { legalActions } from "../engine/legal";
import { roundReducer } from "../engine/reducer";
import { DEFAULT_RULES, type RulesConfig } from "../engine/rules";
import { initialRoundState, type GameEvent, type RoundState, type UserEventType } from "../engine/types";

function deepFreeze<T>(o: T): T {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o as object)) deepFreeze(v);
  }
  return o;
}

const VARIANTS: [string, Partial<RulesConfig>][] = [
  ["defaults", {}],
  ["H17", { dealerHitsSoft17: true }],
  ["6:5", { blackjackPayout: 1.2 }],
  ["no DAS", { doubleAfterSplit: false }],
  ["surrender off", { surrender: "none" }],
  ["double 9-11", { doubleAllowed: "9-11" }],
  ["double 10-11, max 2 hands", { doubleAllowed: "10-11", maxHands: 2 }],
  ["no splitting", { maxHands: 1 }],
  ["no insurance", { insurance: false }],
  ["no peek", { dealerPeek: false, surrender: "none" }],
  ["1 deck, 0.9 penetration", { decks: 1, penetration: 0.9 }],
];

const PLAY_EVENTS: readonly UserEventType[] = ["HIT", "STAND", "DOUBLE", "SPLIT", "SURRENDER", "TAKE_INSURANCE", "DECLINE_INSURANCE"];

function checkInvariants(s: RoundState, base: number, bankrollAtDeal: number): void {
  const { rules } = s;
  if (s.pendingDraw !== null) expect(legalActions(s)).toEqual([]);
  expect(s.player.hands.length).toBeLessThanOrEqual(rules.maxHands);
  expect(s.bankroll!).toBeGreaterThanOrEqual(0);

  for (const h of s.player.hands) {
    if (h.cards.length < 2) continue; // mid-split, waiting for the second card
    const { total } = handValue(h.cards);
    expect(h.status === "busted").toBe(total > 21);
    // A natural stays "playing" only during the insurance prompt; the peek then marks it "blackjack".
    if (total === 21 && s.phase !== "insurance") expect(h.status).not.toBe("playing");
    if (h.splitAces && !rules.hitSplitAces) expect(h.cards).toHaveLength(2);
    if (h.doubled) {
      // 2 cards while the double's one card is still pending, then exactly 3.
      const pendingDouble = s.pendingDraw?.target === "player" && s.player.hands[s.player.activeHandIndex] === h;
      expect(h.cards).toHaveLength(pendingDouble ? 2 : 3);
      expect(h.bet).toBe(base * 2);
    } else {
      expect(h.bet).toBe(base);
    }
    if (h.status === "surrendered") {
      expect(h.cards).toHaveLength(2);
      expect(s.player.hands).toHaveLength(1);
    }
    if (h.status === "blackjack") expect(isBlackjack(h.cards, h.fromSplit)).toBe(true);
    if (h.fromSplit) expect(h.status).not.toBe("blackjack");
  }

  if (s.phase === "playerTurn") {
    expect(s.player.hands[s.player.activeHandIndex]!.status).toBe("playing");
    // The peek has already ruled out a dealer blackjack when the up-card could have one.
    const [up, hole] = s.dealer.cards;
    if (rules.dealerPeek && (isAce(up!) || isTenValue(up!))) {
      expect(s.dealer.peeked).toBe(true);
      expect(isBlackjack([up!, hole!], false)).toBe(false);
    }
    expect(s.dealer.holeRevealed).toBe(false);
  }

  if (s.phase !== "roundOver") {
    expect(s.result).toBeNull();
    return;
  }

  const r = s.result!;
  expect(s.pendingDraw).toBeNull();
  expect(s.dealer.holeRevealed).toBe(true);
  // Money: the bankroll moves by exactly the round's net (US-08).
  expect(s.bankroll! - bankrollAtDeal).toBeCloseTo(r.net, 9);
  const handNet = r.hands.reduce((a, h) => a + h.net, 0);
  expect(r.net).toBeCloseTo(handNet + (r.insurance?.net ?? 0), 9);
  expect(r.totalWagered).toBeCloseTo(r.hands.reduce((a, h) => a + h.bet, 0) + (r.insurance?.bet ?? 0), 9);
  expect(r.initialBet).toBe(base);

  for (const h of r.hands) {
    const expected: Record<typeof h.outcome, number> = {
      blackjack: h.bet * rules.blackjackPayout,
      win: h.bet,
      push: 0,
      loss: -h.bet,
      bust: -h.bet,
      surrender: -h.bet / 2,
    };
    expect(h.net).toBeCloseTo(expected[h.outcome], 9);
  }
  if (r.insurance) expect(r.insurance.net).toBe(r.dealerBlackjack ? 2 * r.insurance.bet : -r.insurance.bet);

  // Dealer: draws only for live hands, and then to a standing total.
  const live = s.player.hands.some((h) => !["busted", "surrendered", "blackjack"].includes(h.status));
  if (!live || r.dealerBlackjack) expect(s.dealer.cards).toHaveLength(2);
  else expect(dealerShouldHit(s.dealer.cards, rules)).toBe(false);
  if (rules.dealerPeek && r.dealerBlackjack) {
    // Peek settles at once: nobody acted, so no doubles, splits or surrender.
    expect(s.player.hands).toHaveLength(1);
    expect(s.player.hands[0]!.cards).toHaveLength(2);
    expect(r.hands[0]!.net).toBeGreaterThanOrEqual(-base);
  }
}

function playRandomRounds(rules: RulesConfig, seed: number, rounds: number): { outcomes: Set<string>; splits: number } {
  const rand = mulberry32(seed);
  const shoe = new LocalShoe({ decks: rules.decks, seed });
  let s = initialRoundState(rules, 1000, 1);
  const outcomes = new Set<string>();
  let splits = 0;
  const step = (e: GameEvent) => {
    const next = roundReducer(deepFreeze(s), e);
    expect(next.lastError, `${e.type} rejected: ${next.lastError?.reason}`).toBeNull();
    s = next;
  };

  for (let n = 0; n < rounds; n++) {
    if (needsReshuffle(shoe.remaining(), shoe.totalCards, rules.penetration) || shoe.midRoundReshuffle) shoe.shuffleSync();
    shoe.markRoundStart();
    if (s.bankroll! < 50) step({ type: "SET_BANKROLL", bankroll: 1000 });
    const base = 1 + Math.floor(rand() * 10);
    step({ type: "PLACE_BET", amount: base });
    const bankrollAtDeal = s.bankroll!;
    step({ type: "DEAL" });
    for (let guard = 0; s.phase !== "roundOver"; guard++) {
      expect(guard).toBeLessThan(200);
      if (s.pendingDraw) {
        step({ type: "CARDS_DRAWN", cards: shoe.drawSync(s.pendingDraw.count) });
      } else {
        const options = legalActions(s).filter((a) => PLAY_EVENTS.includes(a));
        expect(options.length).toBeGreaterThan(0);
        const pick = options[Math.floor(rand() * options.length)]!;
        if (pick === "SPLIT") splits++;
        step({ type: pick } as GameEvent);
      }
      checkInvariants(s, base, bankrollAtDeal);
    }
    for (const h of s.result!.hands) outcomes.add(h.outcome);
    step({ type: "NEXT_ROUND" });
  }
  return { outcomes, splits };
}

describe("engine invariants under seeded random legal play", () => {
  it.each(VARIANTS)("%s: 1,500 rounds keep money, status and dealer invariants", (_name, partial) => {
    const rules = { ...DEFAULT_RULES, ...partial };
    const { outcomes, splits } = playRandomRounds(rules, 20261201, 1500);
    // The random walk must actually reach the interesting branches.
    for (const o of ["win", "loss", "push", "bust", "blackjack"]) expect(outcomes).toContain(o);
    if (rules.surrender === "late") expect(outcomes).toContain("surrender");
    if (rules.maxHands > 1) expect(splits).toBeGreaterThan(0);
  });
});
