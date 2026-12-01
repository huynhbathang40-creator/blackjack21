import baseJson from "../data/strategy/basic-multideck-s17-das.json";
import h17Json from "../data/strategy/h17-adjustments.json";
import type { RulesConfig } from "../engine/rules";
import { applyOverrides, loadOverrides, loadStrategyTable } from "./table";
import type { StrategyTable } from "./types";

export const BASE_TABLE: StrategyTable = loadStrategyTable(baseJson);
export const H17_OVERRIDES = loadOverrides(h17Json);
const H17_TABLE: StrategyTable = { ...applyOverrides(BASE_TABLE, H17_OVERRIDES), name: `${BASE_TABLE.name} + H17 overrides` };

/**
 * Base S17 chart, plus H17 overrides when the dealer hits soft 17. DAS and surrender are
 * handled at decision time (Ph / R resolution). The multi-deck chart is used for every deck
 * count in the draft (rules-spec §6).
 */
export function strategyTableFor(rules: RulesConfig): StrategyTable {
  return rules.dealerHitsSoft17 ? H17_TABLE : BASE_TABLE;
}
