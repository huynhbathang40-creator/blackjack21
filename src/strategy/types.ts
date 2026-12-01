import type { Rank } from "../engine/cards";
import type { PlayAction } from "../engine/types";

export type ChartCode = "H" | "S" | "D" | "Ds" | "P" | "Ph" | "R" | "-";
export const CHART_CODES: readonly ChartCode[] = ["H", "S", "D", "Ds", "P", "Ph", "R", "-"];

export type ChartTable = "hard" | "soft" | "pairs" | "surrender";

/** Mirrors the basic-strategy JSON schema. Every row has 10 entries in `dealerUpcards` order. */
export interface StrategyTable {
  readonly name: string;
  readonly dealerUpcards: readonly Rank[];
  readonly hard: Readonly<Record<string, readonly ChartCode[]>>;
  readonly soft: Readonly<Record<string, readonly ChartCode[]>>;
  readonly pairs: Readonly<Record<string, readonly ChartCode[]>>;
  readonly surrender: Readonly<Record<string, readonly ChartCode[]>>;
}

export interface ChartOverride {
  readonly table: ChartTable;
  readonly row: string;
  readonly upcard: Rank;
  readonly code: ChartCode;
}

export interface Deviation {
  readonly hand: string; // "16", "10,10", "insurance"
  readonly upcard: Rank;
  readonly action: ChartCode | "INSURE";
  readonly index: number;
  readonly direction: "atOrAbove" | "atOrBelow";
}

export interface DecideOptions {
  readonly legal: readonly PlayAction[];
  readonly trueCount?: number;
  readonly deviations?: readonly Deviation[];
  readonly table?: StrategyTable;
}

export interface Decision {
  readonly action: PlayAction;
  readonly code: ChartCode;
  readonly source: "deviation" | "surrender" | "pairs" | "soft" | "hard";
  readonly deviation?: Deviation;
}
