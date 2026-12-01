// QA (Hawk): cut card, reshuffle and count lifecycle (edge cases 58, 59, 60, 64) through the real
// runner and playRoundSync. The runner's counter is captured with a module mock so the count reset
// can be asserted at the start of every round.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cards, StackedShoe, type Short } from "../../tests/fixtures/cards";
import { createCounter, runningCountOf } from "../counting/counter";
import { HI_LO } from "../counting/systems";
import type { Counter } from "../counting/types";
import { cutCardPosition, needsReshuffle } from "../engine/cutCard";
import { legalPlayActions } from "../engine/legal";
import { roundReducer } from "../engine/reducer";
import { DEFAULT_RULES, type RulesConfig } from "../engine/rules";
import { initialRoundState, type RoundState } from "../engine/types";
import { visibleCards } from "../engine/visible";
import { LocalShoe } from "../shoe/LocalShoe";
import { makePolicy, playRoundSync } from "./autoplay";
import { basicFlatArm, basicHiLoArm } from "./presets";
import { createRun } from "./runner";
import type { Policy } from "./types";

const captured = vi.hoisted(() => ({ counters: [] as Counter[] }));
vi.mock("../counting/counter", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../counting/counter")>();
  return {
    ...mod,
    createCounter: (...args: Parameters<typeof mod.createCounter>) => {
      const c = mod.createCounter(...args);
      captured.counters.push(c);
      return c;
    },
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  captured.counters.length = 0;
});

interface RoundStart {
  readonly dealt: number;
  readonly midRoundFlag: boolean;
  readonly runningCount: number | null;
  readonly generation: number;
}

/** Records the shoe and count state each time the runner starts a round. */
function recordRoundStarts(): RoundStart[] {
  const log: RoundStart[] = [];
  const original = LocalShoe.prototype.markRoundStart;
  vi.spyOn(LocalShoe.prototype, "markRoundStart").mockImplementation(function (this: LocalShoe) {
    log.push({
      dealt: this.dealt(),
      midRoundFlag: this.midRoundReshuffle,
      runningCount: captured.counters[0]?.runningCount ?? null,
      generation: this.generation,
    });
    original.call(this);
  });
  return log;
}

function runToEnd(arm: ReturnType<typeof basicFlatArm>) {
  const run = createRun(arm);
  while (!run.step(5000));
  return run.result();
}

describe("cut card between rounds (edge cases 58, 59)", () => {
  it("58: a round that starts with 233 dealt plays to the end past 234 without a reshuffle", () => {
    const shoe = new LocalShoe({ decks: 6, seed: 58 });
    shoe.drawSync(233);
    expect(needsReshuffle(shoe.remaining(), shoe.totalCards, 0.75)).toBe(false);
    shoe.markRoundStart();
    const g = shoe.generation;
    // A long hand: hit hard totals until bust or 21, so the round crosses the cut card.
    const greedy: Policy = {
      bet: () => 1,
      insurance: () => false,
      act: (s) => (legalPlayActions(s).includes("HIT") ? "HIT" : "STAND"),
    };
    let end: RoundState | null = null;
    for (let n = 0; n < 5 && shoe.dealt() <= 234; n++) {
      const start = roundReducer(initialRoundState(DEFAULT_RULES, null, 1), { type: "PLACE_BET", amount: 1 });
      end = playRoundSync(start, shoe, greedy, null);
      expect(end.phase).toBe("roundOver");
    }
    expect(shoe.dealt()).toBeGreaterThan(234);
    expect(shoe.generation).toBe(g); // no shuffle inside a round
    expect(needsReshuffle(shoe.remaining(), shoe.totalCards, 0.75)).toBe(true); // next round reshuffles first
  });

  it("59: the runner reshuffles before any round that would start at or past the cut card, and resets the count to 0", () => {
    const log = recordRoundStarts();
    const r = runToEnd(basicHiLoArm(DEFAULT_RULES, 3000, 59));
    expect(r.roundsPlayed).toBe(3000);
    expect(log).toHaveLength(3000);
    const cut = cutCardPosition(312, 0.75);
    const fresh = log.filter((x) => x.dealt === 0);
    expect(fresh.length).toBeGreaterThan(10); // many shoes went by
    for (const x of log) {
      expect(x.dealt).toBeLessThan(cut);
      expect(x.midRoundFlag).toBe(false);
    }
    for (const x of fresh) expect(x.runningCount).toBe(0);
  });
});

describe("shoe runs out mid-round (edge case 60)", () => {
  // Always split when allowed (rigs many 3- and 4-way splits), otherwise basic strategy.
  const basic = makePolicy(basicFlatArm(DEFAULT_RULES, 1000, 1).config);
  const splitter: Policy = {
    ...basic,
    act: (s, ctx) => (legalPlayActions(s).includes("SPLIT") ? "SPLIT" : basic.act(s, ctx)),
  };
  const rules: RulesConfig = { ...DEFAULT_RULES, decks: 1, penetration: 0.9 };

  it("1 deck, 0.9 penetration, split-heavy play: rounds complete, flag set, no card on the table twice, count rebuilt", () => {
    const shoe = new LocalShoe({ decks: 1, seed: 60 });
    const counter = createCounter(HI_LO, 1);
    let flagged = 0;
    let flaggedMultiHand = 0;
    let state = initialRoundState(rules, null, 1);
    for (let n = 0; n < 4000; n++) {
      if (needsReshuffle(shoe.remaining(), shoe.totalCards, rules.penetration) || shoe.midRoundReshuffle) {
        shoe.shuffleSync();
        counter.reset(1);
      }
      shoe.markRoundStart();
      state = roundReducer(state, { type: "PLACE_BET", amount: 1 });
      state = playRoundSync(state, shoe, splitter, counter);
      expect(state.phase).toBe("roundOver");
      if (shoe.midRoundReshuffle) {
        flagged++;
        if (state.player.hands.length >= 3) flaggedMultiHand++;
        // One deck holds each code once: a duplicate code would mean a table card was reshuffled back in.
        const codes = visibleCards(state).map((c) => c.code);
        expect(new Set(codes).size).toBe(codes.length);
        // The count restarts from the cards on the table (rules-spec §5).
        expect(counter.runningCount).toBe(runningCountOf(visibleCards(state), HI_LO));
      }
      state = roundReducer(state, { type: "NEXT_ROUND" });
    }
    expect(flagged).toBeGreaterThan(0);
    expect(flaggedMultiHand).toBeGreaterThan(0);
  });

  it("the runner records mid-round reshuffles and fully reshuffles before the next round", () => {
    const log = recordRoundStarts();
    const r = runToEnd(basicHiLoArm(rules, 5000, 60));
    expect(r.midRoundReshuffles).toBeGreaterThan(0);
    // Every round starts with the emergency flag cleared by a shuffleSync, never by markRoundStart alone,
    // and after a flagged round the next round starts from a full shoe (dealt 0) with count 0.
    for (const x of log) expect(x.midRoundFlag).toBe(false);
    for (const x of log.filter((y) => y.dealt === 0)) expect(x.runningCount).toBe(0);
  });

  it("after an emergency reshuffle, needsReshuffle alone does NOT trigger the full reshuffle (callers must check midRoundReshuffle; see BUG-002)", () => {
    const shoe = new LocalShoe({ decks: 1, seed: 11 });
    shoe.drawSync(45);
    shoe.markRoundStart();
    shoe.drawSync(5);
    shoe.drawSync(4); // emergency
    expect(shoe.midRoundReshuffle).toBe(true);
    expect(needsReshuffle(shoe.remaining(), shoe.totalCards, 0.9)).toBe(false);
    shoe.markRoundStart();
    expect(shoe.midRoundReshuffle).toBe(false); // flag lost if the caller marks the round first
  });
});

describe("hole card and the count (edge case 64)", () => {
  const policy = makePolicy(basicFlatArm(DEFAULT_RULES, 1000, 1).config);
  const insurer: Policy = { ...policy, insurance: () => true };

  it.each<[string, Short[], Policy]>([
    ["player blackjack vs 9 (no peek)", ["A", "9", "K", "4"], policy],
    ["surrender T,6 vs 9", ["T", "9", "6", "4"], policy],
    ["insurance taken, dealer blackjack", ["T", "A", "9", "K"], insurer],
    ["insurance taken, no dealer blackjack", ["T", "A", "9", "7"], insurer],
    ["split 8s vs 6, dealer draws", ["8", "6", "8", "5", "3", "2", "T", "T", "T"], policy],
    ["soft 20 vs 6, dealer draws several cards", ["A", "6", "9", "5", "A", "4"], policy],
  ])("%s: hole counted once, only after it is revealed", (_n, seq, pol) => {
    const shoe = new StackedShoe(cards(...seq, "2", "2", "2", "2", "2", "2"));
    const counter = createCounter(HI_LO, 6);
    let holeCountedEarly = false;
    const spy: Policy = {
      bet: pol.bet,
      insurance: (s, ctx) => {
        if (counter.runningCount !== runningCountOf(visibleCards(s), HI_LO)) holeCountedEarly = true;
        return pol.insurance(s, ctx);
      },
      act: (s, ctx) => {
        // Before every decision the count equals the face-up cards: the hole is still excluded.
        if (counter.runningCount !== runningCountOf(visibleCards(s), HI_LO)) holeCountedEarly = true;
        return pol.act(s, ctx);
      },
    };
    const start = roundReducer(initialRoundState(DEFAULT_RULES, null, 1), { type: "PLACE_BET", amount: 1 });
    const end = playRoundSync(start, shoe, spy, counter);
    expect(holeCountedEarly).toBe(false);
    expect(end.phase).toBe("roundOver");
    expect(end.dealer.holeRevealed).toBe(true);
    expect(counter.runningCount).toBe(runningCountOf(visibleCards(end), HI_LO));
  });
});
