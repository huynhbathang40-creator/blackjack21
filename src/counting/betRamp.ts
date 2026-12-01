import type { BetRamp } from "./types";

/** Units of the highest step with tc >= step.tc, else `base`. Pass a floored TC (Sully: 1.99 bets 1 unit). */
export function betForTrueCount(ramp: BetRamp, tc: number): number {
  let units = ramp.base;
  let best = -Infinity;
  for (const step of ramp.steps) {
    if (tc >= step.tc && step.tc > best) {
      best = step.tc;
      units = step.units;
    }
  }
  return units;
}
