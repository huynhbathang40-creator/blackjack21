import type { Card } from "./cards";
import type { RulesConfig } from "./rules";

export type HandStatus = "playing" | "stood" | "busted" | "doubled" | "surrendered" | "blackjack";

export interface Hand {
  readonly id: number; // stable within a round, for React keys / layout animation
  readonly cards: readonly Card[];
  readonly bet: number; // already doubled if doubled
  readonly status: HandStatus;
  readonly fromSplit: boolean;
  readonly doubled: boolean; // true even if the doubled hand then busted
  readonly splitAces: boolean;
}

export type Phase =
  | "betting"
  | "dealing"
  | "insurance"
  | "playerTurn"
  | "dealerTurn"
  | "roundOver";

export type DrawTarget = "initial" | "player" | "split" | "dealer";
export interface PendingDraw {
  readonly count: number;
  readonly target: DrawTarget;
}

export interface DealerState {
  readonly cards: readonly Card[]; // [up, hole, ...draws]
  readonly holeRevealed: boolean;
  readonly peeked: boolean;
}

export interface InsuranceState {
  readonly offered: boolean;
  readonly taken: boolean;
  readonly bet: number; // bet / 2 when taken, else 0
}

export type HandOutcome = "blackjack" | "win" | "push" | "loss" | "bust" | "surrender";

export interface HandResult {
  readonly handId: number;
  readonly outcome: HandOutcome;
  readonly bet: number; // final bet (after double)
  readonly net: number;
}

export interface RoundResult {
  readonly hands: readonly HandResult[];
  readonly insurance: { readonly bet: number; readonly net: number } | null;
  readonly net: number;
  readonly initialBet: number;
  readonly totalWagered: number;
  readonly dealerTotal: number;
  readonly dealerBlackjack: boolean;
  readonly dealerBusted: boolean;
}

export type PlayAction = "HIT" | "STAND" | "DOUBLE" | "SPLIT" | "SURRENDER";

export type GameEvent =
  | { readonly type: "SET_RULES"; readonly rules: RulesConfig }
  | { readonly type: "PLACE_BET"; readonly amount: number }
  | { readonly type: "DEAL" }
  | { readonly type: "CARDS_DRAWN"; readonly cards: readonly Card[] }
  | { readonly type: "TAKE_INSURANCE" }
  | { readonly type: "DECLINE_INSURANCE" }
  | { readonly type: "HIT" }
  | { readonly type: "STAND" }
  | { readonly type: "DOUBLE" }
  | { readonly type: "SPLIT" }
  | { readonly type: "SURRENDER" }
  | { readonly type: "NEXT_ROUND" }
  | { readonly type: "SET_BANKROLL"; readonly bankroll: number | null };

/** Events a user (or simulation policy) can choose. CARDS_DRAWN is internal. */
export type UserEventType = Exclude<GameEvent["type"], "CARDS_DRAWN">;

export interface RoundState {
  readonly phase: Phase;
  readonly rules: RulesConfig;
  readonly bankroll: number | null; // units not on the table; null = unlimited (simulation)
  readonly bet: number; // base bet for the current/next round
  readonly player: { readonly hands: readonly Hand[]; readonly activeHandIndex: number };
  readonly dealer: DealerState;
  readonly insurance: InsuranceState;
  readonly pendingDraw: PendingDraw | null;
  readonly result: RoundResult | null; // non-null only in "roundOver"
  readonly roundNumber: number; // increments on DEAL
  readonly lastError: { readonly event: GameEvent["type"]; readonly reason: string } | null;
}

export const EMPTY_DEALER: DealerState = { cards: [], holeRevealed: false, peeked: false };
export const NO_INSURANCE: InsuranceState = { offered: false, taken: false, bet: 0 };

export function initialRoundState(rules: RulesConfig, bankroll: number | null, bet: number): RoundState {
  return {
    phase: "betting",
    rules,
    bankroll,
    bet,
    player: { hands: [], activeHandIndex: 0 },
    dealer: EMPTY_DEALER,
    insurance: NO_INSURANCE,
    pendingDraw: null,
    result: null,
    roundNumber: 0,
    lastError: null,
  };
}
