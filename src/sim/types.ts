import type { RulesConfig } from "../engine/rules";
import type { PlayAction, RoundState } from "../engine/types";
import type { BetRamp, TrueCountRounding } from "../counting/types";

export type PlayPolicyId = "basic" | "basic+deviations" | "mimicDealer" | "neverBust";

export interface SimConfig {
  readonly rules: RulesConfig;
  readonly rounds: number; // 1_000..10_000_000
  readonly seed: number; // uint32; same seed across arms = common random numbers
  readonly play: PlayPolicyId;
  readonly counting: "hi-lo" | null;
  readonly betRamp: BetRamp | null; // null = flat 1 unit; non-null requires counting
  readonly insurance: "never" | "index"; // "index" requires counting (Hi-Lo TC >= 3)
  readonly trueCountRounding: TrueCountRounding;
  readonly bankroll: number; // units, start of each bankroll path (RoR)
  readonly pathRounds: number; // rounds per bankroll path segment
  readonly maxPaths: number;
}

export interface SimArm {
  readonly id: string;
  readonly label: string;
  readonly config: SimConfig;
}

export interface SimProgress {
  readonly armIndex: number;
  readonly armCount: number;
  readonly roundsDone: number;
  readonly roundsTotal: number;
  readonly fraction: number;
  readonly elapsedMs: number;
  readonly roundsPerSecond: number;
  readonly etaMs: number | null;
  readonly partial: { readonly edge: number; readonly se: number };
}

export interface Ci95 {
  readonly low: number;
  readonly high: number;
}

export interface TrueCountBucket {
  readonly tc: number;
  readonly rounds: number;
  readonly frequency: number;
  readonly evPerRound: number;
  readonly edge: number;
  readonly se: number;
  readonly ci95: Ci95;
}

export interface SimulationResult {
  readonly armId: string;
  readonly label: string;
  readonly config: SimConfig;
  readonly roundsPlayed: number;
  readonly handsPlayed: number;
  readonly totalInitialBet: number;
  readonly totalWagered: number;
  readonly net: number;
  readonly evPerRound: number;
  readonly sdPerRound: number;
  readonly sePerRound: number;
  readonly ci95PerRound: Ci95;
  readonly edge: number;
  readonly edgeSe: number;
  readonly edgeCi95: Ci95;
  readonly rates: {
    readonly win: number;
    readonly loss: number;
    readonly push: number;
    readonly playerBlackjack: number;
    readonly dealerBlackjack: number;
    readonly bust: number;
    readonly surrender: number;
    readonly double: number;
    readonly split: number;
    readonly insuranceTaken: number;
    /** Per round, by the round's net units (> 0, = 0, < 0). Additive to interfaces §9 (Ace ruling 7). */
    readonly roundWin: number;
    readonly roundPush: number;
    readonly roundLoss: number;
  };
  readonly byTrueCount: readonly TrueCountBucket[] | null;
  readonly bankrollPaths: {
    readonly startBankroll: number;
    readonly pointEvery: number;
    readonly paths: readonly (readonly number[])[];
    readonly mean: readonly number[];
  };
  readonly riskOfRuin: {
    readonly method: "segments";
    readonly value: number;
    readonly bankroll: number;
    readonly horizonRounds: number;
    readonly paths: number;
  } | null;
  /** Rounds that needed an emergency mid-round reshuffle (rules-spec §5). Additive to interfaces §9. */
  readonly midRoundReshuffles: number;
  readonly durationMs: number;
  readonly roundsPerSecond: number;
}

export interface ArmComparison {
  readonly baselineArmId: string;
  readonly armId: string;
  readonly diffEdge: number;
  readonly se: number;
  readonly ci95: Ci95;
  readonly significant: boolean;
}

export type SimRequest =
  | { readonly type: "run"; readonly runId: string; readonly arms: readonly SimArm[] }
  | { readonly type: "cancel"; readonly runId: string };

export type SimResponse =
  | { readonly type: "progress"; readonly runId: string; readonly progress: SimProgress }
  | { readonly type: "result"; readonly runId: string; readonly results: readonly SimulationResult[] }
  | { readonly type: "cancelled"; readonly runId: string }
  | { readonly type: "error"; readonly runId: string; readonly message: string };

export interface Run {
  step(maxRounds: number): boolean;
  progress(): Omit<SimProgress, "armIndex" | "armCount" | "fraction">;
  result(): SimulationResult;
}

export interface PolicyContext {
  readonly runningCount: number;
  readonly trueCount: number;
}

export interface Policy {
  bet(ctx: PolicyContext): number;
  insurance(state: RoundState, ctx: PolicyContext): boolean;
  act(state: RoundState, ctx: PolicyContext): PlayAction;
}
