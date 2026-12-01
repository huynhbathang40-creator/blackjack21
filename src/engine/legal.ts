import { isAce } from "./cards";
import { handValue, isPair } from "./hand";
import type { Hand, PlayAction, RoundState, UserEventType } from "./types";

const NONE: readonly UserEventType[] = [];

function canAfford(state: RoundState, amount: number): boolean {
  return state.bankroll === null || state.bankroll >= amount;
}

export function activeHand(state: RoundState): Hand | undefined {
  return state.player.hands[state.player.activeHandIndex];
}

function lockedSplitAces(hand: Hand, state: RoundState): boolean {
  return hand.splitAces && !state.rules.hitSplitAces;
}

export function canDouble(state: RoundState, hand: Hand): boolean {
  if (hand.status !== "playing" || hand.cards.length !== 2) return false;
  if (hand.splitAces) return false;
  if (hand.fromSplit && !state.rules.doubleAfterSplit) return false;
  const { total } = handValue(hand.cards);
  const allowed =
    state.rules.doubleAllowed === "any2" ||
    (state.rules.doubleAllowed === "9-11" && total >= 9 && total <= 11) ||
    (state.rules.doubleAllowed === "10-11" && total >= 10 && total <= 11);
  return allowed && canAfford(state, hand.bet);
}

export function canSplit(state: RoundState, hand: Hand): boolean {
  if (hand.status !== "playing" || !isPair(hand.cards)) return false;
  if (state.player.hands.length >= state.rules.maxHands) return false;
  if (hand.splitAces && isAce(hand.cards[0]!) && !state.rules.resplitAces) return false;
  return canAfford(state, hand.bet);
}

export function canSurrender(state: RoundState, hand: Hand): boolean {
  return (
    state.rules.surrender === "late" &&
    hand.status === "playing" &&
    state.player.hands.length === 1 &&
    !hand.fromSplit &&
    hand.cards.length === 2
  );
}

/** Returns [] while pendingDraw !== null. The UI renders buttons only from this. */
export function legalActions(state: RoundState): readonly UserEventType[] {
  if (state.pendingDraw !== null) return NONE;
  switch (state.phase) {
    case "betting": {
      const out: UserEventType[] = ["SET_RULES", "PLACE_BET", "SET_BANKROLL"];
      if (state.bet >= 1 && canAfford(state, state.bet)) out.push("DEAL");
      return out;
    }
    case "insurance": {
      const out: UserEventType[] = [];
      if (canAfford(state, state.bet / 2)) out.push("TAKE_INSURANCE");
      out.push("DECLINE_INSURANCE");
      return out;
    }
    case "playerTurn": {
      const hand = activeHand(state);
      if (!hand || hand.status !== "playing") return NONE;
      const out: UserEventType[] = [];
      if (!lockedSplitAces(hand, state)) out.push("HIT");
      out.push("STAND");
      if (canDouble(state, hand)) out.push("DOUBLE");
      if (canSplit(state, hand)) out.push("SPLIT");
      if (canSurrender(state, hand)) out.push("SURRENDER");
      return out;
    }
    case "roundOver":
      return ["NEXT_ROUND", "SET_BANKROLL"];
    case "dealing":
    case "dealerTurn":
      return NONE;
  }
}

const PLAY_ACTIONS: ReadonlySet<UserEventType> = new Set<UserEventType>(["HIT", "STAND", "DOUBLE", "SPLIT", "SURRENDER"]);

/** legalActions ∩ PlayAction: the `legal` input for strategy/decide. */
export function legalPlayActions(state: RoundState): PlayAction[] {
  return legalActions(state).filter((a): a is PlayAction => PLAY_ACTIONS.has(a));
}
