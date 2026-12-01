import { describe, expect, it } from "vitest";
import { cards, StackedShoe, type Short } from "../../tests/fixtures/cards";
import { createCounter, runningCountOf } from "../counting/counter";
import { DEFAULT_RAMP, HI_LO } from "../counting/systems";
import { roundReducer } from "../engine/reducer";
import { DEFAULT_RULES } from "../engine/rules";
import { initialRoundState } from "../engine/types";
import { visibleCards } from "../engine/visible";
import { LocalShoe } from "../shoe/LocalShoe";
import { makePolicy, playRoundSync } from "./autoplay";
import { basicFlatArm, basicHiLoArm, draftArms } from "./presets";
import { createRun, validateSimConfig } from "./runner";
import { compareArms, Welford } from "./stats";
import type { SimArm, SimulationResult } from "./types";

const strip = (r: SimulationResult) => ({ ...r, durationMs: 0, roundsPerSecond: 0 });

function runToEnd(arm: SimArm): SimulationResult {
  const run = createRun(arm);
  while (!run.step(5000));
  return run.result();
}

describe("validateSimConfig", () => {
  const ok = basicFlatArm(DEFAULT_RULES, 10_000, 1).config;
  it("accepts the draft arms", () => {
    expect(validateSimConfig(ok)).toBeNull();
    expect(validateSimConfig(basicHiLoArm(DEFAULT_RULES, 10_000, 1).config)).toBeNull();
  });
  it.each([
    ["rounds too low", { ...ok, rounds: 999 }],
    ["rounds too high", { ...ok, rounds: 10_000_001 }],
    ["decks 9", { ...ok, rules: { ...DEFAULT_RULES, decks: 9 } }],
    ["penetration 0.4", { ...ok, rules: { ...DEFAULT_RULES, penetration: 0.4 } }],
    ["ramp without counting", { ...ok, betRamp: DEFAULT_RAMP }],
    ["ramp units < 1", { ...ok, counting: "hi-lo" as const, betRamp: { base: 0, steps: [] } }],
    ["insurance index without counting", { ...ok, insurance: "index" as const }],
    ["unbuilt play policy", { ...ok, play: "mimicDealer" as const }],
    ["bad seed", { ...ok, seed: -1 }],
    ["resplit aces (BUG-003, not built)", { ...ok, rules: { ...DEFAULT_RULES, resplitAces: true } }],
  ])("rejects %s", (_n, c) => {
    expect(validateSimConfig(c)).not.toBeNull();
    expect(() => createRun({ id: "x", label: "x", config: c })).toThrow();
  });
});

describe("createRun", () => {
  it("is reproducible: same seed → identical results", () => {
    const a = runToEnd(basicFlatArm(DEFAULT_RULES, 5000, 42));
    const b = runToEnd(basicFlatArm(DEFAULT_RULES, 5000, 42));
    expect(strip(a)).toEqual(strip(b));
    const c = runToEnd(basicFlatArm(DEFAULT_RULES, 5000, 43));
    expect(c.net).not.toBe(a.net);
  });

  it("steps in chunks and reports progress", () => {
    const run = createRun(basicFlatArm(DEFAULT_RULES, 3000, 1));
    expect(run.step(1000)).toBe(false);
    expect(run.progress().roundsDone).toBe(1000);
    expect(run.progress().roundsTotal).toBe(3000);
    expect(run.step(5000)).toBe(true);
    expect(run.progress().roundsDone).toBe(3000);
    expect(run.progress().etaMs).not.toBeNull();
  });

  it("produces plausible flat-bet statistics (20k rounds)", () => {
    const r = runToEnd(basicFlatArm(DEFAULT_RULES, 20_000, 2026));
    expect(r.roundsPlayed).toBe(20_000);
    expect(r.totalInitialBet).toBe(20_000);
    expect(r.handsPlayed).toBeGreaterThan(20_000);
    expect(r.edge).toBeGreaterThan(-0.03);
    expect(r.edge).toBeLessThan(0.03);
    expect(r.sdPerRound).toBeGreaterThan(1.05);
    expect(r.sdPerRound).toBeLessThan(1.25);
    expect(r.edgeCi95.low).toBeLessThan(r.edge);
    expect(r.edgeCi95.high).toBeGreaterThan(r.edge);
    expect(r.rates.playerBlackjack).toBeGreaterThan(0.04);
    expect(r.rates.playerBlackjack).toBeLessThan(0.056);
    expect(r.rates.win + r.rates.loss + r.rates.push + r.rates.surrender).toBeCloseTo(1, 10);
    expect(r.rates.insuranceTaken).toBe(0);
    // Per-round rates (Ace ruling 7): partition the rounds; references ≈ 43% / 8.5% / 48%.
    expect(r.rates.roundWin + r.rates.roundPush + r.rates.roundLoss).toBeCloseTo(1, 10);
    expect(r.rates.roundWin).toBeGreaterThan(0.4);
    expect(r.rates.roundWin).toBeLessThan(0.46);
    expect(r.rates.roundPush).toBeGreaterThan(0.07);
    expect(r.rates.roundPush).toBeLessThan(0.11);
    expect(r.byTrueCount).toBeNull();
    expect(r.edge).toBeCloseTo(r.net / r.totalInitialBet, 12);
  });

  it("Hi-Lo ramp arm: average bet > 1, TC buckets clamped to −6..+8 and summing to 1", () => {
    const r = runToEnd(basicHiLoArm(DEFAULT_RULES, 20_000, 2026));
    expect(r.totalInitialBet / r.roundsPlayed).toBeGreaterThan(1);
    const b = r.byTrueCount!;
    expect(b.length).toBeGreaterThan(3);
    expect(b.every((x) => x.tc >= -6 && x.tc <= 8)).toBe(true);
    expect(b.reduce((acc, x) => acc + x.frequency, 0)).toBeCloseTo(1, 10);
    expect(b.reduce((acc, x) => acc + x.rounds, 0)).toBe(20_000);
    // every bet at TC ≤ 1 is 1 unit, so EV per round equals the edge in those buckets
    for (const x of b.filter((y) => y.tc <= 1)) expect(x.evPerRound).toBeCloseTo(x.edge, 12);
    // and at TC ≥ 5 it is 8 units
    for (const x of b.filter((y) => y.tc >= 5)) expect(x.evPerRound).toBeCloseTo(x.edge * 8, 12);
  });

  it("draftArms: A flat, B Hi-Lo ramp, sharing one seed (common random numbers)", () => {
    const [a, b] = draftArms(DEFAULT_RULES, 1000, 9);
    expect(a!.label).toBe("Basic strategy, flat 1 unit");
    expect(b!.label).toBe("Basic strategy + Hi-Lo bet spread");
    expect(a!.config.seed).toBe(b!.config.seed);
    expect(b!.config.betRamp).toEqual(DEFAULT_RAMP);
    expect(a!.config.betRamp).toBeNull();
  });

  it("bankroll paths: segments of pathRounds, ≤ 200 points each, pointwise mean, RoR", () => {
    const arm = basicFlatArm(DEFAULT_RULES, 5000, 3);
    const r = runToEnd({ ...arm, config: { ...arm.config, pathRounds: 1000, maxPaths: 3, bankroll: 20 } });
    const p = r.bankrollPaths;
    expect(p.pointEvery).toBe(5);
    expect(p.paths).toHaveLength(3);
    expect(p.paths.every((x) => x.length === 201 && x[0] === 20)).toBe(true);
    expect(p.mean).toHaveLength(201);
    expect(p.mean[0]).toBe(20);
    expect(r.riskOfRuin).toMatchObject({ method: "segments", paths: 5, bankroll: 20, horizonRounds: 1000 });
    expect(r.riskOfRuin!.value).toBeGreaterThanOrEqual(0);
    expect(r.riskOfRuin!.value).toBeLessThanOrEqual(1);
  });

  it("1 deck at 0.95 penetration survives mid-round run-outs and records them", () => {
    const arm = basicHiLoArm({ ...DEFAULT_RULES, decks: 1, penetration: 0.95 }, 5000, 5);
    const r = runToEnd(arm);
    expect(r.roundsPlayed).toBe(5000);
    expect(r.midRoundReshuffles).toBeGreaterThan(0);
  });
});

describe("playRoundSync and the count", () => {
  const policy = makePolicy(basicFlatArm(DEFAULT_RULES, 1000, 1).config);

  it.each<[string, Short[]]>([
    ["stand", ["T", "6", "9", "T"]], // 19 vs 16 → dealer draws
    ["dealer blackjack after peek", ["T", "A", "9", "K"]],
    ["player bust", ["T", "6", "6", "T", "T"]],
  ])("counts every card once, the hole card only when revealed (%s)", (_n, seq) => {
    const shoe = new StackedShoe(cards(...seq, "5", "5", "5", "5"));
    const counter = createCounter(HI_LO, 6);
    const start = roundReducer(initialRoundState(DEFAULT_RULES, null, 1), { type: "PLACE_BET", amount: 1 });
    const end = playRoundSync(start, shoe, policy, counter);
    expect(end.phase).toBe("roundOver");
    expect(end.dealer.holeRevealed).toBe(true);
    expect(counter.runningCount).toBe(runningCountOf(visibleCards(end), HI_LO));
  });

  it("after an emergency reshuffle the count restarts from the cards on the table", () => {
    const shoe = new LocalShoe({ decks: 1, seed: 21 });
    shoe.drawSync(50);
    shoe.markRoundStart();
    const counter = createCounter(HI_LO, 1);
    counter.observeAll(cards("2", "2", "2")); // stale count from before
    const start = initialRoundState(DEFAULT_RULES, null, 1);
    const end = playRoundSync(start, shoe, policy, counter);
    expect(shoe.midRoundReshuffle).toBe(true);
    expect(counter.runningCount).toBe(runningCountOf(visibleCards(end), HI_LO));
  });

  it("rejects unbuilt policies", () => {
    expect(() => makePolicy({ ...basicFlatArm(DEFAULT_RULES, 1000, 1).config, play: "neverBust" })).toThrow(/not available/);
  });
});

describe("stats", () => {
  it("Welford matches the two-pass mean and sample variance", () => {
    const xs = [1, -1, 1.5, 0, -0.5, -1, 2, -2, 1, 0];
    const w = new Welford();
    xs.forEach((x) => w.add(x));
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const v = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1);
    expect(w.mean).toBeCloseTo(mean, 12);
    expect(w.variance).toBeCloseTo(v, 12);
    expect(w.se).toBeCloseTo(Math.sqrt(v / xs.length), 12);
  });

  it("compareArms: conservative SE and significance", () => {
    const a = runToEnd(basicFlatArm(DEFAULT_RULES, 2000, 1));
    const fake = { ...a, armId: "b", edge: a.edge + 1, edgeSe: a.edgeSe };
    const c = compareArms(a, fake);
    expect(c.diffEdge).toBeCloseTo(1, 12);
    expect(c.se).toBeCloseTo(Math.SQRT2 * a.edgeSe, 12);
    expect(c.significant).toBe(true);
    expect(compareArms(a, a).significant).toBe(false);
  });
});
