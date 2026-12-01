import type { ArmComparison, Ci95, SimulationResult } from "./types";

export const Z95 = 1.96;

/** Welford online mean/variance (numerically stable). */
export class Welford {
  n = 0;
  mean = 0;
  private m2 = 0;

  add(x: number): void {
    this.n++;
    const d = x - this.mean;
    this.mean += d / this.n;
    this.m2 += d * (x - this.mean);
  }

  /** Sample variance (n − 1). */
  get variance(): number {
    return this.n > 1 ? this.m2 / (this.n - 1) : 0;
  }

  get sd(): number {
    return Math.sqrt(this.variance);
  }

  /** Standard error of the mean. */
  get se(): number {
    return this.n > 0 ? this.sd / Math.sqrt(this.n) : 0;
  }
}

export function ci95(mean: number, se: number): Ci95 {
  return { low: mean - Z95 * se, high: mean + Z95 * se };
}

/** b − a with a conservative SE (independent-arms formula; CRN makes the true SE smaller). */
export function compareArms(a: SimulationResult, b: SimulationResult): ArmComparison {
  const diffEdge = b.edge - a.edge;
  const se = Math.sqrt(a.edgeSe ** 2 + b.edgeSe ** 2);
  const ci = ci95(diffEdge, se);
  return {
    baselineArmId: a.armId,
    armId: b.armId,
    diffEdge,
    se,
    ci95: ci,
    significant: ci.low > 0 || ci.high < 0,
  };
}
