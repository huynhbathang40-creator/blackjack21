/** Motion tokens mirrored from src/styles/tokens.css (Lumen) + Juniper's timing budgets (docs/ux/micro-interactions.md). */

export const dur = { instant: 0.1, quick: 0.18, base: 0.28, slow: 0.42, dealStagger: 0.1 } as const;

export const ease = {
  standard: [0.2, 0, 0, 1],
  emphasized: [0.3, 0, 0, 1.2],
  exit: [0.4, 0, 1, 1],
} as const;

export const spring = {
  snappy: { type: "spring", stiffness: 500, damping: 35 },
  soft: { type: "spring", stiffness: 260, damping: 26 },
} as const;

export type GameSpeed = "normal" | "fast" | "instant";

/** Speed factor k: every Juniper duration is Normal × k. */
export const SPEED_FACTOR: Readonly<Record<GameSpeed, number>> = { normal: 1, fast: 0.5, instant: 0 };

/** Juniper's Normal timings in ms (MI-01 … MI-12). */
export const TIMING = {
  dealTravel: 250,
  dealStagger: 100,
  holePause: 150,
  flip: 300,
  dealerGap: 500,
  reducedDealerGap: 300,
  peekLabel: 400,
  peekClear: 600,
  coachMatchFade: 1500,
  reshuffleMin: 600,
  reshuffleMinFast: 300,
  newShoeLabel: 2000,
  badgeStagger: 150,
  bankrollTick: 400,
  deltaShow: 1500,
  reasonFlash: 2500,
  toast: 6000,
  skeletonAfter: 300,
  celebration: 1000,
  reducedFade: 150,
} as const;

export interface MotionPrefs {
  /** Speed factor (Instant = 0). */
  readonly k: number;
  /** OS prefers-reduced-motion. */
  readonly reduced: boolean;
  /** No animation at all: Instant speed. */
  readonly instant: boolean;
}

/** Duration in seconds for a Normal-ms budget under the current prefs (reduced → ≤150 ms fades). */
export function seconds(prefs: MotionPrefs, normalMs: number): number {
  if (prefs.instant) return 0;
  if (prefs.reduced) return Math.min(normalMs, TIMING.reducedFade) / 1000;
  return (normalMs * prefs.k) / 1000;
}
