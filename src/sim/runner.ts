import { createCounter } from "../counting/counter";
import { HI_LO } from "../counting/systems";
import type { Counter } from "../counting/types";
import { needsReshuffle } from "../engine/cutCard";
import { roundReducer } from "../engine/reducer";
import { initialRoundState, type RoundState } from "../engine/types";
import { LocalShoe } from "../shoe/LocalShoe";
import { makePolicy, playRoundSync } from "./autoplay";
import { ci95, Welford } from "./stats";
import type { Run, SimArm, SimConfig, SimulationResult, TrueCountBucket } from "./types";

export const SIM_LIMITS = {
  rounds: { min: 1_000, max: 10_000_000 },
  decks: { min: 1, max: 8 },
  penetration: { min: 0.5, max: 0.95 },
} as const;

const TC_MIN = -6;
const TC_MAX = 8;
const MAX_PATH_POINTS = 200;

/** Error message or null. Re-validated in the worker (overview §7). */
export function validateSimConfig(c: SimConfig): string | null {
  const { rounds, rules } = c;
  if (!Number.isInteger(rounds) || rounds < SIM_LIMITS.rounds.min || rounds > SIM_LIMITS.rounds.max) {
    return `rounds must be ${SIM_LIMITS.rounds.min.toLocaleString("en-US")}–${SIM_LIMITS.rounds.max.toLocaleString("en-US")}`;
  }
  if (!Number.isInteger(rules.decks) || rules.decks < SIM_LIMITS.decks.min || rules.decks > SIM_LIMITS.decks.max) {
    return `decks must be ${SIM_LIMITS.decks.min}–${SIM_LIMITS.decks.max}`;
  }
  if (!(rules.penetration >= SIM_LIMITS.penetration.min && rules.penetration <= SIM_LIMITS.penetration.max)) {
    return `penetration must be ${SIM_LIMITS.penetration.min}–${SIM_LIMITS.penetration.max}`;
  }
  if (!Number.isInteger(c.seed) || c.seed < 0 || c.seed > 0xffffffff) return "seed must be an unsigned 32-bit integer";
  if (c.play !== "basic") return `Play policy "${c.play}" is not available in this draft`;
  if (c.betRamp) {
    if (c.counting === null) return "A bet ramp needs a counting system";
    if (c.betRamp.base < 1 || c.betRamp.steps.some((s) => !(s.units >= 1) || !Number.isFinite(s.tc))) {
      return "Bet ramp units must be at least 1";
    }
    if (!Number.isInteger(c.betRamp.base) || c.betRamp.steps.some((s) => !Number.isInteger(s.units))) {
      return "Bet ramp units must be whole numbers";
    }
  }
  if (c.insurance === "index" && c.counting === null) return "Insurance by index needs a counting system";
  if (!(c.bankroll > 0)) return "bankroll must be positive";
  if (!Number.isInteger(c.pathRounds) || c.pathRounds < 1) return "pathRounds must be a positive integer";
  if (!Number.isInteger(c.maxPaths) || c.maxPaths < 0) return "maxPaths must be a non-negative integer";
  return null;
}

interface BucketAcc {
  readonly net: Welford;
  initialBet: number;
  sumNet: number;
}

const now = (): number => performance.now();

export function createRun(arm: SimArm): Run {
  const config = arm.config;
  const err = validateSimConfig(config);
  if (err) throw new Error(err);
  const { rules } = config;
  const rounding = config.trueCountRounding;

  const shoe = new LocalShoe({ decks: rules.decks, seed: config.seed });
  const counter: Counter | null = config.counting === "hi-lo" ? createCounter(HI_LO, rules.decks) : null;
  const policy = makePolicy(config);
  let state: RoundState = initialRoundState(rules, null, 1);

  // Accumulators
  const perRound = new Welford();
  let rounds = 0;
  let hands = 0;
  let totalInitialBet = 0;
  let totalWagered = 0;
  let net = 0;
  let wins = 0, losses = 0, pushes = 0, busts = 0, surrenders = 0;
  let playerBj = 0, dealerBj = 0, doubles = 0, splits = 0, insured = 0;
  let roundWins = 0, roundPushes = 0, roundLosses = 0;
  let midRoundReshuffles = 0;
  let forceShuffle = false;
  const buckets = new Map<number, BucketAcc>();

  // Bankroll path segments
  const pointEvery = Math.max(1, Math.ceil(config.pathRounds / MAX_PATH_POINTS));
  const paths: number[][] = [];
  let segBalance = config.bankroll;
  let segRounds = 0;
  let segRuined = false;
  let segPoints: number[] = [config.bankroll];
  let fullSegments = 0;
  let ruinedSegments = 0;

  let elapsed = 0;

  function playOne(): void {
    if (forceShuffle || needsReshuffle(shoe.remaining(), shoe.totalCards, rules.penetration)) {
      shoe.shuffleSync();
      counter?.reset(rules.decks);
      forceShuffle = false;
    }
    shoe.markRoundStart();
    const rc = counter ? counter.runningCount : 0;
    const tc = counter ? counter.trueCount(shoe.remaining(), rounding) : 0;
    const bet = policy.bet({ runningCount: rc, trueCount: tc });
    state = roundReducer(state, { type: "PLACE_BET", amount: bet });
    if (state.lastError) throw new Error(`Bet rejected: ${state.lastError.reason}`);
    state = playRoundSync(state, shoe, policy, counter, rounding);
    const result = state.result!;

    if (shoe.midRoundReshuffle) {
      midRoundReshuffles++;
      forceShuffle = true; // full reshuffle before the next round
    }

    rounds++;
    hands += result.hands.length;
    totalInitialBet += result.initialBet;
    totalWagered += result.totalWagered;
    net += result.net;
    perRound.add(result.net);
    if (result.net > 0) roundWins++;
    else if (result.net < 0) roundLosses++;
    else roundPushes++;
    for (const h of result.hands) {
      switch (h.outcome) {
        case "win":
        case "blackjack":
          wins++;
          break;
        case "loss":
          losses++;
          break;
        case "bust":
          losses++;
          busts++;
          break;
        case "push":
          pushes++;
          break;
        case "surrender":
          surrenders++;
          break;
      }
    }
    const ph = state.player.hands;
    if (ph.some((h) => h.status === "blackjack")) playerBj++;
    if (result.dealerBlackjack) dealerBj++;
    if (ph.some((h) => h.doubled)) doubles++;
    if (ph.length > 1) splits++;
    if (result.insurance) insured++;

    if (counter) {
      const key = Math.min(TC_MAX, Math.max(TC_MIN, Math.floor(tc)));
      let b = buckets.get(key);
      if (!b) {
        b = { net: new Welford(), initialBet: 0, sumNet: 0 };
        buckets.set(key, b);
      }
      b.net.add(result.net);
      b.initialBet += result.initialBet;
      b.sumNet += result.net;
    }

    // Bankroll path segment
    segBalance += result.net;
    if (segBalance <= 0) segRuined = true;
    segRounds++;
    if (segRounds % pointEvery === 0) segPoints.push(segBalance);
    if (segRounds === config.pathRounds) {
      fullSegments++;
      if (segRuined) ruinedSegments++;
      if (paths.length < config.maxPaths) paths.push(segPoints);
      segBalance = config.bankroll;
      segRounds = 0;
      segRuined = false;
      segPoints = [config.bankroll];
    }

    state = roundReducer(state, { type: "NEXT_ROUND" });
  }

  function partial(): { edge: number; se: number } {
    const meanBet = rounds > 0 ? totalInitialBet / rounds : 1;
    return { edge: totalInitialBet > 0 ? net / totalInitialBet : 0, se: perRound.se / meanBet };
  }

  return {
    step(maxRounds: number): boolean {
      const t0 = now();
      const target = Math.min(config.rounds, rounds + maxRounds);
      while (rounds < target) playOne();
      elapsed += now() - t0;
      return rounds >= config.rounds;
    },

    progress() {
      const rps = elapsed > 0 ? (rounds / elapsed) * 1000 : 0;
      return {
        roundsDone: rounds,
        roundsTotal: config.rounds,
        elapsedMs: elapsed,
        roundsPerSecond: rps,
        etaMs: rps > 0 ? ((config.rounds - rounds) / rps) * 1000 : null,
        partial: partial(),
      };
    },

    result(): SimulationResult {
      const meanBet = rounds > 0 ? totalInitialBet / rounds : 1;
      const edge = totalInitialBet > 0 ? net / totalInitialBet : 0;
      const edgeSe = perRound.se / meanBet;
      const byTrueCount: TrueCountBucket[] | null = counter
        ? [...buckets.entries()]
            .sort(([a], [b]) => a - b)
            .map(([tc, b]) => {
              const bucketMeanBet = b.initialBet / b.net.n;
              const bEdge = b.initialBet > 0 ? b.sumNet / b.initialBet : 0;
              const se = b.net.se / bucketMeanBet;
              return {
                tc,
                rounds: b.net.n,
                frequency: b.net.n / rounds,
                evPerRound: b.net.mean,
                edge: bEdge,
                se,
                ci95: ci95(bEdge, se),
              };
            })
        : null;
      const mean =
        paths.length > 0
          ? paths[0]!.map((_, i) => paths.reduce((acc, p) => acc + (p[i] ?? 0), 0) / paths.length)
          : [];
      const handsDen = Math.max(1, hands);
      const roundsDen = Math.max(1, rounds);
      return {
        armId: arm.id,
        label: arm.label,
        config,
        roundsPlayed: rounds,
        handsPlayed: hands,
        totalInitialBet,
        totalWagered,
        net,
        evPerRound: perRound.mean,
        sdPerRound: perRound.sd,
        sePerRound: perRound.se,
        ci95PerRound: ci95(perRound.mean, perRound.se),
        edge,
        edgeSe,
        edgeCi95: ci95(edge, edgeSe),
        rates: {
          win: wins / handsDen,
          loss: losses / handsDen,
          push: pushes / handsDen,
          playerBlackjack: playerBj / roundsDen,
          dealerBlackjack: dealerBj / roundsDen,
          bust: busts / handsDen,
          surrender: surrenders / handsDen,
          double: doubles / roundsDen,
          split: splits / roundsDen,
          insuranceTaken: insured / roundsDen,
          roundWin: roundWins / roundsDen,
          roundPush: roundPushes / roundsDen,
          roundLoss: roundLosses / roundsDen,
        },
        byTrueCount,
        bankrollPaths: { startBankroll: config.bankroll, pointEvery, paths, mean },
        riskOfRuin:
          fullSegments >= 2
            ? {
                method: "segments",
                value: ruinedSegments / fullSegments,
                bankroll: config.bankroll,
                horizonRounds: config.pathRounds,
                paths: fullSegments,
              }
            : null,
        midRoundReshuffles,
        durationMs: elapsed,
        roundsPerSecond: elapsed > 0 ? (rounds / elapsed) * 1000 : 0,
      };
    },
  };
}
