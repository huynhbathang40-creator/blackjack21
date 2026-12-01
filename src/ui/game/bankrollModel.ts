import { isRecord } from "../../lib/storage";

export const START_BANKROLL = 1000;
export const DEFAULT_BET = 10;

export interface SessionStats {
  readonly rounds: number;
  readonly net: number;
  readonly decisions: number;
  readonly matched: number;
}

export interface SavedBankroll {
  readonly bankroll: number;
  readonly bet: number;
  readonly stats: SessionStats;
}

export const EMPTY_STATS: SessionStats = { rounds: 0, net: 0, decisions: 0, matched: 0 };
export const DEFAULT_BANKROLL: SavedBankroll = { bankroll: START_BANKROLL, bet: DEFAULT_BET, stats: EMPTY_STATS };

const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : d);

export function parseBankroll(v: unknown): SavedBankroll {
  if (!isRecord(v)) return DEFAULT_BANKROLL;
  const s = isRecord(v.stats) ? v.stats : {};
  return {
    bankroll: num(v.bankroll, START_BANKROLL),
    bet: Math.round(num(v.bet, DEFAULT_BET)),
    stats: {
      rounds: num(s.rounds, 0),
      net: typeof s.net === "number" && Number.isFinite(s.net) ? s.net : 0,
      decisions: num(s.decisions, 0),
      matched: num(s.matched, 0),
    },
  };
}
