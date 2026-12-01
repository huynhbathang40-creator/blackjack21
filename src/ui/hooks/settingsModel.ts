import { DEFAULT_RULES, normalizeRules, type RulesConfig } from "../../engine";
import { isRecord } from "../../lib/storage";
import type { GameSpeed } from "../motion/presets";

export type ThemeSetting = "dark" | "light" | "system";

export interface Settings {
  readonly rules: RulesConfig;
  readonly hint: boolean;
  readonly count: boolean;
  readonly speed: GameSpeed;
  readonly theme: ThemeSetting;
  /** First-time Hi-Lo coach mark has been shown. */
  readonly countCoachSeen: boolean;
  /** First-run note ("Press Deal to start") closed for good. */
  readonly firstRunDone: boolean;
}

/** Penetration range offered in the settings UI (Ace ruling 5). The engine accepts 0.5–0.95. */
export const UI_PENETRATION = { min: 0.5, max: 0.9, step: 0.05 } as const;
export const DECK_OPTIONS = [1, 2, 4, 6, 8] as const;

export const DEFAULT_SETTINGS: Settings = {
  rules: DEFAULT_RULES,
  hint: true,
  count: false,
  speed: "normal",
  theme: "dark",
  countCoachSeen: false,
  firstRunDone: false,
};

const SPEEDS: readonly GameSpeed[] = ["normal", "fast", "instant"];
const THEMES: readonly ThemeSetting[] = ["dark", "light", "system"];

/** Validates and repairs stored settings; anything unknown falls back to defaults. */
export function parseSettings(v: unknown): Settings {
  if (!isRecord(v)) return DEFAULT_SETTINGS;
  const rules = isRecord(v.rules) ? normalizeRules(v.rules as Partial<RulesConfig>) : DEFAULT_RULES;
  const pen = Math.min(UI_PENETRATION.max, Math.max(UI_PENETRATION.min, rules.penetration));
  const bool = (x: unknown, d: boolean) => (typeof x === "boolean" ? x : d);
  return {
    rules: { ...rules, penetration: pen },
    hint: bool(v.hint, DEFAULT_SETTINGS.hint),
    count: bool(v.count, DEFAULT_SETTINGS.count),
    speed: SPEEDS.includes(v.speed as GameSpeed) ? (v.speed as GameSpeed) : DEFAULT_SETTINGS.speed,
    theme: THEMES.includes(v.theme as ThemeSetting) ? (v.theme as ThemeSetting) : DEFAULT_SETTINGS.theme,
    countCoachSeen: bool(v.countCoachSeen, false),
    firstRunDone: bool(v.firstRunDone, false),
  };
}

/** True when two rule sets need a new shoe between them (decks change). */
export function shoeLevelChange(a: RulesConfig, b: RulesConfig): boolean {
  return a.decks !== b.decks;
}

export function rulesEqual(a: RulesConfig, b: RulesConfig): boolean {
  return (Object.keys(a) as (keyof RulesConfig)[]).every((k) => a[k] === b[k]);
}

/** "6D · S17 · 3:2 · DAS · LS · 75%" style summary. */
export function rulesSummary(r: RulesConfig): string {
  return [
    `${r.decks} ${r.decks === 1 ? "deck" : "decks"}`,
    r.dealerHitsSoft17 ? "H17" : "S17",
    r.blackjackPayout === 1.2 ? "BJ pays 6:5" : "BJ pays 3:2",
    r.doubleAfterSplit ? "DAS" : "no DAS",
    r.surrender === "late" ? "late surrender" : "no surrender",
    `${Math.round(r.penetration * 100)}% penetration`,
  ].join(" · ");
}

export function rulesShortTag(r: RulesConfig): string {
  return `${r.decks}D ${r.dealerHitsSoft17 ? "H17" : "S17"} ${r.blackjackPayout === 1.2 ? "6:5" : "3:2"}`;
}
