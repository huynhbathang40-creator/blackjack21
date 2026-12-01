import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_RULES, normalizeRules, type RulesConfig } from "../../engine";
import { loadJson, saveJson, STORAGE_KEYS } from "../../lib/storage";
import { DEFAULT_SETTINGS, parseSettings, type Settings } from "./settingsModel";

interface SettingsApi {
  readonly settings: Settings;
  update(patch: Partial<Omit<Settings, "rules">>): void;
  setRules(patch: Partial<RulesConfig>): void;
  restoreDefaultRules(): void;
}

const SettingsContext = createContext<SettingsApi | null>(null);

function loadSettings(): Settings {
  return parseSettings(loadJson(STORAGE_KEYS.settings, (v): v is unknown => true, DEFAULT_SETTINGS));
}

function useSystemLight(): boolean {
  const [light, setLight] = useState(() =>
    typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: light)").matches : false,
  );
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const mq = matchMedia("(prefers-color-scheme: light)");
    const on = () => setLight(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return light;
}

export function SettingsProvider({ children }: { readonly children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const systemLight = useSystemLight();

  useEffect(() => saveJson(STORAGE_KEYS.settings, settings), [settings]);

  const light = settings.theme === "light" || (settings.theme === "system" && systemLight);
  useEffect(() => {
    const el = document.documentElement;
    if (light) el.setAttribute("data-theme", "light");
    else el.removeAttribute("data-theme");
  }, [light]);

  const update = useCallback((patch: Partial<Omit<Settings, "rules">>) => setSettings((s) => ({ ...s, ...patch })), []);
  const setRules = useCallback(
    (patch: Partial<RulesConfig>) => setSettings((s) => ({ ...s, rules: normalizeRules({ ...s.rules, ...patch }) })),
    [],
  );
  const restoreDefaultRules = useCallback(() => setSettings((s) => ({ ...s, rules: DEFAULT_RULES })), []);

  const api = useMemo(() => ({ settings, update, setRules, restoreDefaultRules }), [settings, update, setRules, restoreDefaultRules]);
  return <SettingsContext.Provider value={api}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsApi {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside <SettingsProvider>");
  return ctx;
}
