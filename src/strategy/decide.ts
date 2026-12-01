import { rankOf, type Card, type Rank } from "../engine/cards";
import { handValue, isPair } from "../engine/hand";
import type { RulesConfig } from "../engine/rules";
import type { Hand, PlayAction } from "../engine/types";
import { strategyTableFor } from "./forRules";
import { cell } from "./table";
import type { ChartCode, DecideOptions, Decision, Deviation } from "./types";

function pairKey(rank: Rank): string {
  return `${rank},${rank}`;
}

/** Resolves a chart code to a legal action; null means "not resolvable here, keep looking". */
function resolve(code: ChartCode, legal: readonly PlayAction[], rules: RulesConfig): PlayAction | null {
  const can = (a: PlayAction) => legal.includes(a);
  switch (code) {
    case "H":
      return can("HIT") ? "HIT" : "STAND";
    case "S":
      return "STAND";
    case "D":
      return can("DOUBLE") ? "DOUBLE" : can("HIT") ? "HIT" : "STAND";
    case "Ds":
      return can("DOUBLE") ? "DOUBLE" : "STAND";
    case "P":
      return can("SPLIT") ? "SPLIT" : null;
    case "Ph":
      if (!can("SPLIT")) return null;
      return rules.doubleAfterSplit ? "SPLIT" : can("HIT") ? "HIT" : "STAND";
    case "R":
      return can("SURRENDER") ? "SURRENDER" : null;
    case "-":
      return null;
  }
}

function handKeys(hand: Hand): { pair: string | null; total: number; soft: boolean } {
  const v = handValue(hand.cards);
  const pair = isPair(hand.cards) ? pairKey(rankOf(hand.cards[0]!)) : null;
  return { pair, total: v.total, soft: v.soft };
}

function findDeviation(
  deviations: readonly Deviation[],
  keys: { pair: string | null; total: number; soft: boolean },
  upcard: Rank,
  trueCount: number,
): Deviation | undefined {
  const tc = Math.floor(trueCount);
  return deviations.find((d) => {
    if (d.upcard !== upcard || d.action === "INSURE") return false;
    const handMatch = d.hand === keys.pair || (!keys.soft && d.hand === String(keys.total));
    if (!handMatch) return false;
    return d.direction === "atOrAbove" ? tc >= d.index : tc <= d.index;
  });
}

/**
 * Basic-strategy decision for the active hand (Sully's `lookup` order):
 * deviation → surrender → pairs → soft → hard. Always returns one of `options.legal`.
 */
export function decide(hand: Hand, upcard: Card, rules: RulesConfig, options: DecideOptions): Decision {
  const table = options.table ?? strategyTableFor(rules);
  const legal = options.legal;
  const up = rankOf(upcard);
  const keys = handKeys(hand);

  // 1. Count-based deviation (not used by the draft policies; supported for later).
  if (options.deviations && options.trueCount !== undefined) {
    const d = findDeviation(options.deviations, keys, up, options.trueCount);
    if (d && d.action !== "INSURE") {
      const action = resolve(d.action, legal, rules);
      if (action) return { action, code: d.action, source: "deviation", deviation: d };
    }
  }

  // 2. Surrender: pair key takes precedence over the total key; total keys are HARD totals only.
  if (legal.includes("SURRENDER")) {
    const pairRow = keys.pair !== null ? cell(table, "surrender", keys.pair, up) : undefined;
    const code = pairRow ?? (keys.soft ? undefined : cell(table, "surrender", String(keys.total), up));
    if (code === "R") return { action: "SURRENDER", code, source: "surrender" };
  }

  // 3. Pairs, only when a split is allowed. Otherwise the pair is played as its total.
  if (keys.pair !== null && legal.includes("SPLIT")) {
    const code = cell(table, "pairs", keys.pair, up);
    if (code) {
      const action = resolve(code, legal, rules);
      if (action) return { action, code, source: "pairs" };
    }
  }

  // 4. Soft totals. Soft 12 → H; soft 20+ → S.
  if (keys.soft) {
    let code: ChartCode;
    if (keys.total <= 12) code = "H";
    else if (keys.total >= 20) code = cell(table, "soft", `A,${keys.total - 11}`, up) ?? "S";
    else code = cell(table, "soft", `A,${keys.total - 11}`, up) ?? "H";
    return { action: resolve(code, legal, rules) ?? fallback(legal), code, source: "soft" };
  }

  // 5. Hard totals. ≤ 8 → H; ≥ 17 → S.
  let code: ChartCode;
  if (keys.total <= 8) code = "H";
  else if (keys.total >= 17) code = "S";
  else code = cell(table, "hard", String(keys.total), up) ?? "H";
  return { action: resolve(code, legal, rules) ?? fallback(legal), code, source: "hard" };
}

function fallback(legal: readonly PlayAction[]): PlayAction {
  return legal.includes("STAND") ? "STAND" : (legal[0] ?? "STAND");
}

/** Basic strategy never takes insurance. With deviations, take it when the "insurance" index holds. */
export function decideInsurance(trueCount: number | null, deviations: readonly Deviation[] | null): boolean {
  if (trueCount === null || deviations === null) return false;
  const tc = Math.floor(trueCount);
  return deviations.some(
    (d) => d.action === "INSURE" && (d.direction === "atOrAbove" ? tc >= d.index : tc <= d.index),
  );
}
