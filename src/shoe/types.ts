import type { Card } from "../engine/cards";

export type ShoeSource = "api" | "local";

export interface Shoe {
  readonly decks: number;
  readonly totalCards: number; // decks × 52
  readonly source: ShoeSource; // FallbackShoe reports its current delegate
  readonly generation: number; // +1 on every shuffle (incl. emergency / fallback swap)
  remaining(): number;
  /** Resolves with exactly `count` cards. Reshuffles first if fewer remain (generation++). */
  draw(count: number): Promise<Card[]>;
  /** Full reset: all cards back, shuffled. */
  shuffle(): Promise<void>;
  /**
   * Optional (LocalShoe, and FallbackShoe when serving locally): marks the start of a round so an
   * emergency mid-round reshuffle can leave the cards on the table out of the new shoe (rules-spec §5).
   */
  markRoundStart?(): void;
  /**
   * Optional (LocalShoe; FallbackShoe forwards it): true when the current round needed an emergency
   * reshuffle that left the table cards out, so the shoe must be fully reshuffled before the next
   * round (rules-spec §5). ApiShoe's emergency reshuffle is already a full /shuffle/.
   */
  readonly midRoundReshuffle?: boolean;
}

export interface SyncShoe {
  readonly decks: number;
  readonly totalCards: number;
  readonly generation: number;
  remaining(): number;
  drawSync(count: number): Card[];
  shuffleSync(): void;
}

export type ShoeErrorKind = "network" | "timeout" | "api" | "notFound" | "invalidResponse";

export class ShoeError extends Error {
  readonly kind: ShoeErrorKind;
  override readonly cause?: unknown;
  constructor(kind: ShoeErrorKind, message: string, cause?: unknown) {
    super(message);
    this.name = "ShoeError";
    this.kind = kind;
    if (cause !== undefined) this.cause = cause;
  }
}
