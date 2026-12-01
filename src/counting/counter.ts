import { rankOf, type Card } from "../engine/cards";
import type { CountingSystem, Counter, TrueCountRounding } from "./types";

export function tagOf(card: Card, system: CountingSystem): number {
  return system.tags[rankOf(card)];
}

export function runningCountOf(cards: readonly Card[], system: CountingSystem): number {
  let rc = 0;
  for (const c of cards) rc += tagOf(c, system);
  return rc;
}

/**
 * True count = rc / decks remaining, with decks = remainingCards / 52 clamped to at least
 * `minDecks` (0.5 by default) so the TC stays finite near the end of a shoe.
 * "floor" (default) rounds toward −∞: +2.9 → 2, −0.4 → −1.
 */
export function trueCount(
  rc: number,
  remainingCards: number,
  rounding: TrueCountRounding = "floor",
  minDecks = 0.5,
): number {
  let decks = remainingCards / 52;
  if (rounding === "halfDeck") decks = Math.round(decks * 2) / 2;
  if (decks < minDecks) decks = minDecks;
  // rc * 52 / remaining is exact for integer inputs (avoids 6 / (156/52) style float noise).
  const exact = decks === remainingCards / 52 ? (rc * 52) / remainingCards : rc / decks;
  return rounding === "exact" ? exact : Math.floor(exact);
}

class MutableCounter implements Counter {
  readonly system: CountingSystem;
  private rc: number;

  constructor(system: CountingSystem, decks: number) {
    this.system = system;
    this.rc = system.initialRunningCount(decks);
  }

  get runningCount(): number {
    return this.rc;
  }

  observe(card: Card): void {
    this.rc += this.system.tags[rankOf(card)];
  }

  observeAll(cards: readonly Card[]): void {
    for (const c of cards) this.observe(c);
  }

  reset(decks: number): void {
    this.rc = this.system.initialRunningCount(decks);
  }

  trueCount(remainingCards: number, rounding: TrueCountRounding = "floor"): number {
    return trueCount(this.rc, remainingCards, rounding, this.system.minDecksRemaining);
  }
}

/** Mutable counter for the simulation hot loop. The UI derives counts instead (overview §5). */
export function createCounter(system: CountingSystem, decks: number): Counter {
  return new MutableCounter(system, decks);
}
