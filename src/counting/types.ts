import type { Card, Rank } from "../engine/cards";

export interface CountingSystem {
  readonly id: string;
  readonly name: string;
  readonly balanced: boolean;
  readonly tags: Readonly<Record<Rank, number>>;
  /** Divisor clamp for the true count, in decks (hi-lo.json `minDecksRemaining`). */
  readonly minDecksRemaining: number;
  initialRunningCount(decks: number): number;
}

/** floor: Sully's default. exact: no rounding. halfDeck: decks remaining to nearest 0.5, then floor. */
export type TrueCountRounding = "floor" | "exact" | "halfDeck";

export interface Counter {
  readonly system: CountingSystem;
  readonly runningCount: number;
  observe(card: Card): void;
  observeAll(cards: readonly Card[]): void;
  reset(decks: number): void;
  trueCount(remainingCards: number, rounding?: TrueCountRounding): number;
}

export interface BetRamp {
  readonly base: number;
  readonly steps: readonly { readonly tc: number; readonly units: number }[];
}
