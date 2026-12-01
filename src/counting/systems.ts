import hiLoJson from "../data/counting/hi-lo.json";
import { RANKS, type Rank } from "../engine/cards";
import type { BetRamp, CountingSystem } from "./types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Adapter for Sully's counting/*.json. Validates tags for every rank and throws on bad data. */
export function loadCountingSystem(json: unknown): CountingSystem {
  if (!isRecord(json) || typeof json.id !== "string" || !isRecord(json.tags)) {
    throw new Error("Counting system JSON needs id and tags");
  }
  const rawTags = json.tags;
  const tags = {} as Record<Rank, number>;
  for (const r of RANKS) {
    const t = rawTags[r];
    if (typeof t !== "number" || !Number.isFinite(t)) throw new Error(`${json.id}: missing tag for ${r}`);
    tags[r] = t;
  }
  const irc = typeof json.initialRunningCount === "number" ? json.initialRunningCount : 0;
  const tc = isRecord(json.trueCount) ? json.trueCount : {};
  const minDecks = typeof tc.minDecksRemaining === "number" && tc.minDecksRemaining > 0 ? tc.minDecksRemaining : 0.5;
  return {
    id: json.id,
    name: typeof json.name === "string" ? json.name : json.id,
    balanced: json.balanced !== false,
    tags,
    minDecksRemaining: minDecks,
    initialRunningCount: () => irc,
  };
}

/**
 * Adapter for `betSpread.ramp` in Sully's JSON: the open-ended low entry (minTrueCount null)
 * becomes `base`; every other entry is a step at its minTrueCount.
 */
export function loadBetRamp(json: unknown): BetRamp {
  if (!isRecord(json) || !isRecord(json.betSpread) || !Array.isArray(json.betSpread.ramp)) {
    throw new Error("Counting JSON has no betSpread.ramp");
  }
  let base = 1;
  const steps: { tc: number; units: number }[] = [];
  for (const e of json.betSpread.ramp as unknown[]) {
    if (!isRecord(e) || typeof e.units !== "number" || e.units < 1) throw new Error("Bad ramp entry");
    if (e.minTrueCount === null) base = e.units;
    else if (typeof e.minTrueCount === "number") steps.push({ tc: e.minTrueCount, units: e.units });
    else throw new Error("Bad ramp minTrueCount");
  }
  steps.sort((a, b) => a.tc - b.tc);
  return { base, steps };
}

/** Parses hi-lo.json `insurance.take` ("trueCount >= 3") into the index. */
export function loadInsuranceIndex(json: unknown): number {
  const take = isRecord(json) && isRecord(json.insurance) ? json.insurance.take : undefined;
  const m = typeof take === "string" ? /trueCount\s*>=\s*(-?\d+(?:\.\d+)?)/.exec(take) : null;
  if (!m) throw new Error("Counting JSON has no insurance index");
  return Number(m[1]);
}

export const HI_LO: CountingSystem = loadCountingSystem(hiLoJson);
export const DEFAULT_RAMP: BetRamp = loadBetRamp(hiLoJson);
export const HI_LO_INSURANCE_INDEX: number = loadInsuranceIndex(hiLoJson);
