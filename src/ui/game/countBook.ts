import { visibleCards, type RoundState } from "../../engine";
import { HI_LO, runningCountOf, trueCount } from "../../counting";

/**
 * The displayed Hi-Lo count is derived (overview §5): committed count of finished rounds since the
 * shuffle, plus the face-up cards of the current round. `adjust` removes cards that were already on
 * the table when an emergency mid-round reshuffle started a new shoe.
 */
export interface CountBook {
  readonly committed: number;
  readonly committedRound: number;
  readonly adjust: number;
}

export function freshBook(state: RoundState): CountBook {
  return { committed: 0, committedRound: state.roundNumber, adjust: 0 };
}

function tableCount(state: RoundState): number {
  return runningCountOf(visibleCards(state), HI_LO);
}

export function displayRunningCount(book: CountBook, state: RoundState): number {
  if (book.committedRound === state.roundNumber) return book.committed;
  return book.committed + tableCount(state) + book.adjust;
}

/** At roundOver: fold this round's cards into the committed count. */
export function commitRound(book: CountBook, state: RoundState): CountBook {
  return { committed: displayRunningCount(book, state), committedRound: state.roundNumber, adjust: 0 };
}

/**
 * Emergency mid-round reshuffle (BUG-002, Ace's ruling):
 * - local shoe: the table cards stay out of the new shoe, so the count restarts from the tags of
 *   the cards on the table (rules-spec §5, same as the simulator);
 * - API shoe: /shuffle/ puts every card back, so the count restarts at 0 without the table cards.
 */
export function midRoundReset(stateBeforeNewCards: RoundState, source: "api" | "local"): CountBook {
  return { committed: 0, committedRound: -1, adjust: source === "local" ? 0 : -tableCount(stateBeforeNewCards) };
}

/** Decks left for display, to the nearest half deck (min 0.5). */
export function decksLeftDisplay(remaining: number): number {
  return Math.max(0.5, Math.round((remaining / 52) * 2) / 2);
}

/** Sully's spec (hi-lo.json): rc / exact decks remaining, floored, min 0.5 decks. */
export function displayTrueCount(rc: number, remaining: number): number {
  return trueCount(rc, remaining, "floor");
}

export function signed(n: number): string {
  if (n === 0) return "0";
  return n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}
