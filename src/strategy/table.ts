import { RANKS, type Rank } from "../engine/cards";
import { CHART_CODES, type ChartCode, type ChartOverride, type ChartTable, type StrategyTable } from "./types";

const TABLES: readonly ChartTable[] = ["hard", "soft", "pairs", "surrender"];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function checkUpcards(v: unknown, where: string): readonly Rank[] {
  if (!Array.isArray(v) || v.length !== RANKS.length || v.some((r, i) => r !== RANKS[i])) {
    throw new Error(`${where}: dealerUpcards must be ${JSON.stringify(RANKS)}`);
  }
  return RANKS;
}

function checkRows(v: unknown, where: string): Record<string, readonly ChartCode[]> {
  if (!isRecord(v)) throw new Error(`${where}: expected an object of rows`);
  const out: Record<string, readonly ChartCode[]> = {};
  for (const [key, row] of Object.entries(v)) {
    if (!Array.isArray(row) || row.length !== 10) throw new Error(`${where}.${key}: row must have 10 entries`);
    for (const code of row) {
      if (!CHART_CODES.includes(code as ChartCode)) throw new Error(`${where}.${key}: unknown code ${JSON.stringify(code)}`);
    }
    out[key] = row as ChartCode[];
  }
  return out;
}

/** Validates Sully's basic-strategy JSON (row lengths = 10, known codes) and throws on bad data. */
export function loadStrategyTable(json: unknown): StrategyTable {
  if (!isRecord(json)) throw new Error("Strategy JSON must be an object");
  const name = typeof json.name === "string" ? json.name : "Basic strategy";
  return {
    name,
    dealerUpcards: checkUpcards(json.dealerUpcards, name),
    hard: checkRows(json.hard, `${name}.hard`),
    soft: checkRows(json.soft, `${name}.soft`),
    pairs: checkRows(json.pairs, `${name}.pairs`),
    surrender: checkRows(json.surrender ?? {}, `${name}.surrender`),
  };
}

/**
 * Adapter for Sully's h17-adjustments.json: whole replacement rows per table key
 * (`merge`: "plain key overwrite"). Expanded into cell overrides.
 */
export function loadOverrides(json: unknown): readonly ChartOverride[] {
  if (!isRecord(json)) throw new Error("Overrides JSON must be an object");
  const where = typeof json.name === "string" ? json.name : "overrides";
  const upcards = checkUpcards(json.dealerUpcards, where);
  const out: ChartOverride[] = [];
  for (const table of TABLES) {
    if (json[table] === undefined) continue;
    const rows = checkRows(json[table], `${where}.${table}`);
    for (const [row, codes] of Object.entries(rows)) {
      codes.forEach((code, i) => out.push({ table, row, upcard: upcards[i]!, code }));
    }
  }
  return out;
}

export function applyOverrides(t: StrategyTable, overrides: readonly ChartOverride[]): StrategyTable {
  const copy = {
    hard: { ...t.hard },
    soft: { ...t.soft },
    pairs: { ...t.pairs },
    surrender: { ...t.surrender },
  } as Record<ChartTable, Record<string, readonly ChartCode[]>>;
  for (const o of overrides) {
    const rows = copy[o.table];
    const row = rows[o.row] ? rows[o.row]!.slice() : new Array<ChartCode>(10).fill("-");
    row[RANKS.indexOf(o.upcard)] = o.code;
    rows[o.row] = row;
  }
  return { ...t, ...copy };
}

/** Chart cell lookup; undefined when the row does not exist. */
export function cell(t: StrategyTable, table: ChartTable, row: string, upcard: Rank): ChartCode | undefined {
  return t[table][row]?.[RANKS.indexOf(upcard)];
}
