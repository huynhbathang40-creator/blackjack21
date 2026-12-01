/** localStorage helpers that never throw (private mode, quota, bad JSON). Keys are versioned: bsl:v1:*. */

export const STORAGE_KEYS = {
  settings: "bsl:v1:settings",
  bankroll: "bsl:v1:bankroll",
  sim: "bsl:v1:sim",
} as const;

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadJson<T>(key: string, isValid: (v: unknown) => v is T, fallback: T): T {
  const s = storage();
  if (!s) return fallback;
  try {
    const raw = s.getItem(key);
    if (raw === null) return fallback;
    const v: unknown = JSON.parse(raw);
    return isValid(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): void {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota / private mode
  }
}

/** Accept-anything guard for loadJson when the caller validates/repairs the value itself. */
export function anyJson(_v: unknown): _v is unknown {
  return true;
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
