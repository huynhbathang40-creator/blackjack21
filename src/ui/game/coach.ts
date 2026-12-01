import { activeHand, handValue, isPair, legalPlayActions, rankOf, type Hand, type PlayAction, type RoundState } from "../../engine";
import { decide, type ChartCode } from "../../strategy";

export const ACTION_LABEL: Readonly<Record<PlayAction, string>> = {
  HIT: "Hit",
  STAND: "Stand",
  DOUBLE: "Double",
  SPLIT: "Split",
  SURRENDER: "Surrender",
};

const CODE_ACTION: Readonly<Partial<Record<ChartCode, PlayAction>>> = {
  H: "HIT",
  S: "STAND",
  D: "DOUBLE",
  Ds: "DOUBLE",
  P: "SPLIT",
  Ph: "SPLIT",
  R: "SURRENDER",
};

export interface Hint {
  readonly action: PlayAction;
  /** Caption above the action bar (MI-05). */
  readonly text: string;
}

/** Basic-strategy recommendation for the active hand, or null outside the player's decision point. */
export function hintFor(state: RoundState): Hint | null {
  if (state.phase !== "playerTurn" || state.pendingDraw) return null;
  const hand = activeHand(state);
  const up = state.dealer.cards[0];
  if (!hand || !up || hand.status !== "playing") return null;
  const legal = legalPlayActions(state);
  if (legal.length === 0) return null;
  const d = decide(hand, up, state.rules, { legal });
  const intended = CODE_ACTION[d.code];
  const text =
    intended && intended !== d.action
      ? `Basic strategy: ${ACTION_LABEL[intended]} (not allowed), so ${ACTION_LABEL[d.action]}`
      : `Basic strategy: ${ACTION_LABEL[d.action]}`;
  return { action: d.action, text };
}

/** "16", "soft 18", "a pair of 8s". */
export function handDescription(hand: Hand): string {
  if (hand.cards.length === 2 && isPair(hand.cards)) {
    const r = rankOf(hand.cards[0]!);
    return `a pair of ${r === "A" ? "aces" : r === "10" ? "tens" : `${r}s`}`;
  }
  const v = handValue(hand.cards);
  return v.soft ? `soft ${v.total}` : String(v.total);
}

function upcardName(state: RoundState): string {
  const up = state.dealer.cards[0];
  if (!up) return "";
  const r = rankOf(up);
  return r === "A" ? "an Ace" : r;
}

export type Coach =
  | { readonly kind: "match"; readonly text: string }
  | { readonly kind: "mismatch"; readonly text: string };

/** Neutral feedback after an action (MI-05, US-05). Never "wrong", never red. */
export function coachFor(state: RoundState, action: PlayAction, hint: Hint): Coach {
  if (action === hint.action) return { kind: "match", text: "Matches basic strategy" };
  const hand = activeHand(state)!;
  return {
    kind: "mismatch",
    text: `You chose ${ACTION_LABEL[action]}. Basic strategy says ${ACTION_LABEL[hint.action]} on ${handDescription(hand)} vs ${upcardName(state)}.`,
  };
}

export const INSURANCE_HINT = "Basic strategy: decline insurance";
