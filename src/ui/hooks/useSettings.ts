import { createContext, useContext } from "react";
import type { RulesConfig } from "../../engine";
import type { Settings } from "./settingsModel";

export interface SettingsApi {
  readonly settings: Settings;
  update(patch: Partial<Omit<Settings, "rules">>): void;
  setRules(patch: Partial<RulesConfig>): void;
  restoreDefaultRules(): void;
}

export const SettingsContext = createContext<SettingsApi | null>(null);

export function useSettings(): SettingsApi {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside <SettingsProvider>");
  return ctx;
}
