import { activeHand, isAce, isPair, legalActions, type PlayAction, type RoundState } from "../../engine";

export type TableAction = PlayAction | "DEAL" | "TAKE_INSURANCE" | "DECLINE_INSURANCE";

/** Max bet per round (Ace's defaults). */
export const MAX_BET = 100;
export const CHIP_VALUES = [1, 5, 25, 100] as const;

/**
 * Juniper's exact disabled-reason copy (MI-04). Returns null when the action is allowed.
 * `busy` covers UI-level locks: a draw in flight, peek, reshuffle.
 */
export function actionReason(
  state: RoundState,
  action: TableAction,
  ctx: { readonly busy: string | null; readonly bet: number },
): string | null {
  const legal = legalActions(state);
  const bankroll = state.bankroll ?? Infinity;

  if (action === "DEAL") {
    if (ctx.busy) return ctx.busy;
    if (state.phase !== "betting" && state.phase !== "roundOver") return "Finish this round first";
    if (bankroll < 1) return "Out of units";
    if (ctx.bet < 1) return "Place a bet to deal";
    if (ctx.bet > bankroll) return "Bet is more than your bankroll";
    return null;
  }

  if (action === "TAKE_INSURANCE" || action === "DECLINE_INSURANCE") {
    if (state.phase !== "insurance") return "Wait for your turn";
    if (ctx.busy) return ctx.busy;
    if (!legal.includes(action)) return "Not enough units for insurance";
    return null;
  }

  // Play actions
  if (state.phase === "betting" || state.phase === "roundOver") return "Place a bet and deal first";
  if (state.phase === "insurance") return "Answer insurance first";
  if (state.phase === "dealing") return "Dealing…";
  if (ctx.busy) return ctx.busy;
  if (state.pendingDraw) return "Drawing a card…";
  if (state.phase !== "playerTurn") return "Wait for your turn";
  if (legal.includes(action)) return null;

  const hand = activeHand(state);
  if (!hand) return "Wait for your turn";
  switch (action) {
    case "HIT":
      return "Split aces get one card each";
    case "STAND":
      return "Wait for your turn";
    case "DOUBLE":
      if (hand.splitAces) return "Split aces get one card each";
      if (hand.cards.length !== 2) return "Double only on your first two cards";
      if (hand.fromSplit && !state.rules.doubleAfterSplit) return "Double after split is off in Settings";
      if (bankroll < hand.bet) return "Not enough units to double";
      return "Double isn't allowed on this total";
    case "SPLIT":
      if (!isPair(hand.cards)) return "Split needs a pair";
      if (state.player.hands.length >= state.rules.maxHands) return `Maximum ${state.rules.maxHands} hands`;
      if (hand.splitAces && hand.cards[0] && isAce(hand.cards[0]) && !state.rules.resplitAces) return "Split aces can't be split again";
      if (bankroll < hand.bet) return "Not enough units to split";
      return "Split needs a pair";
    case "SURRENDER":
      if (state.rules.surrender === "none") return "Surrender is off in Settings";
      if (state.player.hands.length > 1 || hand.fromSplit) return "Surrender isn't allowed after a split";
      return "Surrender only on your first two cards";
  }
}

/** Reason a chip can't be added, or null. Bet ≤ min(bankroll, 100). */
export function chipReason(value: number, bet: number, bankroll: number, locked: boolean): string | null {
  if (locked) return "Bets change between rounds";
  if (bet + value > MAX_BET) return `Max bet is ${MAX_BET} units`;
  if (bet + value > bankroll) return `Only ${bankroll} ${bankroll === 1 ? "unit" : "units"} left`;
  return null;
}

/** Greedy chip breakdown for the bet spot (visual only). */
export function chipStack(amount: number): number[] {
  const out: number[] = [];
  let left = amount;
  for (const v of [...CHIP_VALUES].reverse()) {
    while (left >= v) {
      out.push(v);
      left -= v;
    }
  }
  return out;
}
