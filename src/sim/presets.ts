import { DEFAULT_RAMP } from "../counting/systems";
import type { RulesConfig } from "../engine/rules";
import type { SimArm, SimConfig } from "./types";

/** Shared defaults for both draft arms (US-09). */
export function baseSimConfig(rules: RulesConfig, rounds: number, seed: number): SimConfig {
  return {
    rules,
    rounds,
    seed,
    play: "basic",
    counting: null,
    betRamp: null,
    insurance: "never",
    trueCountRounding: "floor",
    bankroll: 1000,
    pathRounds: 10_000,
    maxPaths: 20,
  };
}

/** Arm A: basic strategy, flat 1 unit. */
export function basicFlatArm(rules: RulesConfig, rounds: number, seed: number): SimArm {
  return { id: "basic-flat", label: "Basic strategy, flat 1 unit", config: baseSimConfig(rules, rounds, seed) };
}

/** Arm B: basic strategy + Hi-Lo bet spread (1–8 ramp from hi-lo.json). Insurance still declined (draft). */
export function basicHiLoArm(rules: RulesConfig, rounds: number, seed: number): SimArm {
  return {
    id: "basic-hilo-ramp",
    label: "Basic strategy + Hi-Lo bet spread",
    config: { ...baseSimConfig(rules, rounds, seed), counting: "hi-lo", betRamp: DEFAULT_RAMP },
  };
}

/** The two draft arms with the same seed (common random numbers). */
export function draftArms(rules: RulesConfig, rounds: number, seed: number): SimArm[] {
  return [basicFlatArm(rules, rounds, seed), basicHiLoArm(rules, rounds, seed)];
}
