import { describe, expect, it } from "vitest";
import baseJson from "../data/strategy/basic-multideck-s17-das.json";
import h17Json from "../data/strategy/h17-adjustments.json";
import { card, cards, Table, type Short } from "../../tests/fixtures/cards";
import { legalPlayActions } from "../engine/legal";
import { DEFAULT_RULES, type RulesConfig } from "../engine/rules";
import type { Hand, PlayAction } from "../engine/types";
import { decide, decideInsurance } from "./decide";
import { BASE_TABLE, strategyTableFor } from "./forRules";
import { applyOverrides, cell, loadOverrides, loadStrategyTable } from "./table";
import { CHART_CODES } from "./types";

const H17: RulesConfig = { ...DEFAULT_RULES, dealerHitsSoft17: true };
const ALL: PlayAction[] = ["HIT", "STAND", "DOUBLE", "SPLIT", "SURRENDER"];
const NO_SURRENDER: PlayAction[] = ["HIT", "STAND", "DOUBLE", "SPLIT"];

function hand(c: Short[], extra: Partial<Hand> = {}): Hand {
  return { id: 0, cards: cards(...c), bet: 1, status: "playing", fromSplit: false, doubled: false, splitAces: false, ...extra };
}

/** Legal actions the engine itself would offer: hint for the live table position. */
function hintAt(t: Table): PlayAction {
  const s = t.state;
  return decide(s.player.hands[s.player.activeHandIndex]!, s.dealer.cards[0]!, s.rules, { legal: legalPlayActions(s) }).action;
}

describe("strategy JSON (edge case 57)", () => {
  it.each([
    ["basic-multideck-s17-das.json", baseJson],
    ["h17-adjustments.json", h17Json],
  ])("%s: every row has 10 valid codes", (_name, json) => {
    const j = json as unknown as Record<string, Record<string, string[]>>;
    for (const t of ["hard", "soft", "pairs", "surrender"]) {
      for (const row of Object.values(j[t] ?? {})) {
        expect(row).toHaveLength(10);
        for (const code of row) expect(CHART_CODES).toContain(code);
      }
    }
  });

  it("loadStrategyTable throws on a short row or an unknown code", () => {
    const bad = structuredClone(baseJson) as unknown as { hard: Record<string, string[]> };
    bad.hard["12"] = ["H"];
    expect(() => loadStrategyTable(bad)).toThrow(/10 entries/);
    const bad2 = structuredClone(baseJson) as unknown as { hard: Record<string, string[]> };
    bad2.hard["12"]![0] = "X";
    expect(() => loadStrategyTable(bad2)).toThrow(/unknown code/);
  });

  it("loadOverrides expands Sully's whole-row format into cell overrides and adds new rows", () => {
    const o = loadOverrides(h17Json);
    expect(o).toContainEqual({ table: "hard", row: "11", upcard: "A", code: "D" });
    const t = applyOverrides(BASE_TABLE, o);
    expect(cell(t, "surrender", "17", "A")).toBe("R");
    expect(cell(t, "surrender", "17", "10")).toBe("-");
    expect(cell(BASE_TABLE, "surrender", "17", "A")).toBeUndefined(); // base untouched
  });

  it("H17 changes exactly the six documented cells", () => {
    const base = strategyTableFor(DEFAULT_RULES);
    const h17 = strategyTableFor(H17);
    const diffs: string[] = [];
    for (const t of ["hard", "soft", "pairs", "surrender"] as const) {
      const keys = new Set([...Object.keys(base[t]), ...Object.keys(h17[t])]);
      for (const k of keys) {
        base.dealerUpcards.forEach((u) => {
          const a = cell(base, t, k, u) ?? "-";
          const b = cell(h17, t, k, u) ?? "-";
          if (a !== b) diffs.push(`${t} ${k} vs ${u}: ${a} -> ${b}`);
        });
      }
    }
    expect(diffs.sort()).toEqual(
      [
        "hard 11 vs A: H -> D",
        "soft A,7 vs 2: S -> Ds",
        "soft A,8 vs 6: S -> Ds",
        "surrender 15 vs A: - -> R",
        "surrender 17 vs A: - -> R",
        "surrender 8,8 vs A: - -> R",
      ].sort(),
    );
  });
});

describe("chart lookups (edge cases 51-56)", () => {
  it.each<[string, Short[], Short, RulesConfig, PlayAction[], PlayAction]>([
    ["51: 12 vs 4 → S", ["T", "2"], "4", DEFAULT_RULES, ALL, "STAND"],
    ["51: 12 vs 3 → H", ["T", "2"], "3", DEFAULT_RULES, ALL, "HIT"],
    ["51: 11 vs A (S17) → H", ["6", "5"], "A", DEFAULT_RULES, ALL, "HIT"],
    ["51: 11 vs A (H17) → D", ["6", "5"], "A", H17, ALL, "DOUBLE"],
    ["52: A,8 vs 6 (S17) → S", ["A", "8"], "6", DEFAULT_RULES, ALL, "STAND"],
    ["52: A,8 vs 6 (H17) → Ds", ["A", "8"], "6", H17, ALL, "DOUBLE"],
    ["53: H17 15 vs A → R", ["T", "5"], "A", H17, ALL, "SURRENDER"],
    ["53: H17 17 vs A → R", ["T", "7"], "A", H17, ALL, "SURRENDER"],
    ["53: H17 8,8 vs A → R", ["8", "8"], "A", H17, ALL, "SURRENDER"],
    ["53: H17 15 vs A, surrender off → H", ["T", "5"], "A", { ...H17, surrender: "none" }, NO_SURRENDER, "HIT"],
    ["53: H17 17 vs A, surrender off → S", ["T", "7"], "A", { ...H17, surrender: "none" }, NO_SURRENDER, "STAND"],
    ["53: H17 8,8 vs A, surrender off → P", ["8", "8"], "A", { ...H17, surrender: "none" }, NO_SURRENDER, "SPLIT"],
    ["54: 6,6 vs 2 DAS → P", ["6", "6"], "2", DEFAULT_RULES, ALL, "SPLIT"],
    ["54: 6,6 vs 2 no DAS → H", ["6", "6"], "2", { ...DEFAULT_RULES, doubleAfterSplit: false }, ALL, "HIT"],
    ["54: 4,4 vs 5 DAS → P", ["4", "4"], "5", DEFAULT_RULES, ALL, "SPLIT"],
    ["54: 4,4 vs 5 no DAS → H", ["4", "4"], "5", { ...DEFAULT_RULES, doubleAfterSplit: false }, ALL, "HIT"],
    ["55: A,A with split not allowed → soft 12 → H", ["A", "A"], "6", DEFAULT_RULES, ["HIT", "STAND", "DOUBLE"], "HIT"],
    ["56: 9,9 vs 7 → S", ["9", "9"], "7", DEFAULT_RULES, ALL, "STAND"],
    ["56: 9,9 vs A → S", ["9", "9"], "A", DEFAULT_RULES, ALL, "STAND"],
    ["56: 5,5 vs 9 → D", ["5", "5"], "9", DEFAULT_RULES, ALL, "DOUBLE"],
    ["56: 5,5 vs T → H", ["5", "5"], "T", DEFAULT_RULES, ALL, "HIT"],
    ["A,A vs A → P", ["A", "A"], "A", DEFAULT_RULES, ALL, "SPLIT"],
    ["hard 8 or less → H", ["3", "5"], "5", DEFAULT_RULES, ALL, "HIT"],
    ["hard 17+ → S", ["T", "8"], "A", DEFAULT_RULES, ALL, "STAND"],
    ["soft 20 → S", ["A", "9"], "6", DEFAULT_RULES, ALL, "STAND"],
    ["multi-card soft 17 uses A,6 (A,2,4 vs 3 → H, no double)", ["A", "2", "4"], "3", DEFAULT_RULES, ["HIT", "STAND"], "HIT"],
  ])("%s", (_name, c, up, rules, legal, expected) => {
    expect(decide(hand(c), card(up), rules, { legal }).action).toBe(expected);
  });

  it("returns the raw code and source", () => {
    const d = decide(hand(["A", "7"]), card("3"), DEFAULT_RULES, { legal: ["HIT", "STAND"] });
    expect(d).toMatchObject({ code: "Ds", source: "soft", action: "STAND" });
  });
});

describe("hints at the table (edge cases 21, 23-25, 32-34, 37-42)", () => {
  const t = (c: Short[], rules: Partial<RulesConfig> = {}) => new Table({ cards: c, rules, bankroll: 100 }).deal();

  it("21: basic strategy always declines insurance", () => {
    expect(decideInsurance(null, null)).toBe(false);
    expect(decideInsurance(5, null)).toBe(false);
  });

  it("decideInsurance follows an insurance index when deviations are given", () => {
    const dev = [{ hand: "insurance", upcard: "A" as const, action: "INSURE" as const, index: 3, direction: "atOrAbove" as const }];
    expect(decideInsurance(2.9, dev)).toBe(false);
    expect(decideInsurance(3, dev)).toBe(true);
  });

  it("23: three-card 11 → D resolves to Hit", () => {
    expect(hintAt(t(["2", "9", "3", "7", "6"]).do("HIT"))).toBe("HIT");
  });

  it("24: A,7 vs 3 → Double; A,2,5 vs 3 (soft 18, 3 cards) → Stand", () => {
    expect(hintAt(t(["A", "3", "7", "T"]))).toBe("DOUBLE");
    expect(hintAt(t(["A", "3", "2", "T", "5"]).do("HIT"))).toBe("STAND");
  });

  it("25: A,2 vs 5 → Double; A,2,2 vs 5 → Hit", () => {
    expect(hintAt(t(["A", "5", "2", "T"]))).toBe("DOUBLE");
    expect(hintAt(t(["A", "5", "2", "T", "2"]).do("HIT"))).toBe("HIT");
  });

  it("32: a 4th 8,8 with 4 hands plays as hard 16 (no surrender after a split): Hit vs T, Stand vs 6", () => {
    const vsT = t(["8", "T", "8", "7", "8", "2", "8", "3", "8", "4"]).do("SPLIT", "SPLIT", "SPLIT");
    expect(hintAt(vsT)).toBe("HIT");
    const vs6 = t(["8", "6", "8", "T", "8", "2", "8", "3", "8", "4"]).do("SPLIT", "SPLIT", "SPLIT");
    expect(hintAt(vs6)).toBe("STAND");
  });

  it("33: split 9s, hand 9,2 vs 6: DAS → Double; no DAS → Hit", () => {
    expect(hintAt(t(["9", "6", "9", "T", "2", "5"]).do("SPLIT"))).toBe("DOUBLE");
    expect(hintAt(t(["9", "6", "9", "T", "2", "5"], { doubleAfterSplit: false }).do("SPLIT"))).toBe("HIT");
  });

  it("34: K,Q → Stand", () => {
    expect(hintAt(t(["K", "6", "Q", "T"]))).toBe("STAND");
  });

  it.each<[string, Short[], Partial<RulesConfig>, PlayAction]>([
    ["37: T,6 vs 9 → Surrender", ["T", "9", "6", "7"], {}, "SURRENDER"],
    ["38: T,5 vs T → Surrender", ["T", "T", "5", "7"], {}, "SURRENDER"],
    ["38: T,5 vs 9 → Hit", ["T", "9", "5", "7"], {}, "HIT"],
    ["39: 8,8 vs T (S17) → Split, not surrender", ["8", "T", "8", "7"], {}, "SPLIT"],
    ["41: surrender off, T,6 vs T → Hit", ["T", "T", "6", "7"], { surrender: "none" }, "HIT"],
    ["41: surrender off, T,5 vs T → Hit", ["T", "T", "5", "7"], { surrender: "none" }, "HIT"],
    ["42: A,5 vs T → never surrender, Hit", ["A", "T", "5", "7"], {}, "HIT"],
  ])("%s", (_n, c, rules, expected) => {
    expect(hintAt(t(c, rules))).toBe(expected);
  });

  it("40: 4,2,T (16 on 3 cards) vs T → Hit (no surrender)", () => {
    expect(hintAt(t(["4", "T", "2", "7", "T"]).do("HIT"))).toBe("HIT");
  });

  it("US-05: with surrender off a hint never says Surrender", () => {
    const rules: RulesConfig = { ...DEFAULT_RULES, surrender: "none" };
    for (const up of ["9", "T", "A"] as Short[]) {
      for (const c of [["T", "6"], ["T", "5"], ["9", "7"], ["8", "8"]] as Short[][]) {
        expect(decide(hand(c), card(up), rules, { legal: NO_SURRENDER }).action).not.toBe("SURRENDER");
      }
    }
  });

  it("always returns one of the legal actions", () => {
    const d = decide(hand(["5", "6"]), card("6"), DEFAULT_RULES, { legal: ["STAND"] });
    expect(d.action).toBe("STAND");
  });
});

describe("deviations (supported for later; not used by draft policies)", () => {
  const dev = [{ hand: "16", upcard: "10" as const, action: "S" as const, index: 0, direction: "atOrAbove" as const }];
  it("applies a matching deviation when its index holds (floored TC)", () => {
    const d = decide(hand(["T", "6"]), card("K"), DEFAULT_RULES, { legal: ["HIT", "STAND"], deviations: dev, trueCount: 0.4 });
    expect(d).toMatchObject({ action: "STAND", source: "deviation" });
  });
  it("ignores it below the index", () => {
    const d = decide(hand(["T", "6"]), card("K"), DEFAULT_RULES, { legal: ["HIT", "STAND"], deviations: dev, trueCount: -0.1 });
    expect(d).toMatchObject({ action: "HIT", source: "hard" });
  });
});
