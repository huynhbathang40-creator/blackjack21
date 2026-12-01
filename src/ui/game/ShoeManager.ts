import type { Card } from "../../engine";
import { createShoe, FallbackShoe, type Shoe, type ShoeError, type ShoeMode, type ShoeSource } from "../../shoe";

export interface ShoeInfo {
  readonly decks: number;
  readonly totalCards: number;
  readonly remaining: number;
  readonly generation: number;
  readonly source: ShoeSource;
  /** Serving from a local shoe (explicit ?shoe=local, or after the API fallback). */
  readonly local: boolean;
  readonly fellBack: boolean;
  /** The user asked for local mode in the URL (e2e / offline). */
  readonly explicitLocal: boolean;
}

export interface ShoeManagerOptions {
  readonly decks: number;
  readonly mode: ShoeMode;
  /** Fixed seed from the URL (deterministic), or null for a fresh crypto seed per local shoe. */
  readonly seed: number | null;
  readonly randomSeed: () => number;
  readonly onFallback: (reason: ShoeError) => void;
}

/**
 * Owns the current Shoe and publishes a snapshot of its mutable fields for React
 * (useSyncExternalStore). Rebuilds the shoe when the deck count changes or on "New shoe".
 * Once the API has failed, every later shoe is local for the session (F8, no flapping).
 */
export class ShoeManager {
  private shoe: Shoe;
  private fellBack = false;
  private genOffset = 0;
  private snapshot: ShoeInfo;
  private readonly listeners = new Set<() => void>();
  private readonly opts: ShoeManagerOptions;

  constructor(opts: ShoeManagerOptions) {
    this.opts = opts;
    this.shoe = this.build(opts.decks);
    this.snapshot = this.compute();
  }

  private build(decks: number): Shoe {
    const mode: ShoeMode = this.opts.mode === "local" || this.fellBack ? "local" : "api";
    const shoe = createShoe({
      decks,
      mode,
      seed: this.opts.seed ?? this.opts.randomSeed(),
      onFallback: (reason) => {
        this.fellBack = true;
        this.opts.onFallback(reason);
        this.emit();
      },
    });
    if (shoe instanceof FallbackShoe) void shoe.whenReady().then(() => this.emit());
    return shoe;
  }

  private compute(): ShoeInfo {
    const s = this.shoe;
    const explicitLocal = this.opts.mode === "local";
    return {
      decks: s.decks,
      totalCards: s.totalCards,
      remaining: s.remaining(),
      generation: this.genOffset + s.generation,
      source: s.source,
      local: explicitLocal || this.fellBack || s.source === "local",
      fellBack: this.fellBack,
      explicitLocal,
    };
  }

  private emit(): void {
    this.snapshot = this.compute();
    this.listeners.forEach((l) => l());
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): ShoeInfo => this.snapshot;

  get current(): Shoe {
    return this.shoe;
  }

  async draw(count: number): Promise<Card[]> {
    const cards = await this.shoe.draw(count);
    this.emit();
    return cards;
  }

  /** Full reshuffle between rounds; a different deck count (or `fresh`) builds a new shoe. */
  async reshuffle(decks: number, fresh: boolean): Promise<void> {
    if (fresh || decks !== this.shoe.decks) {
      // generation must keep increasing across shoes so the count resets.
      const before = this.shoe.generation;
      this.shoe = this.build(decks);
      this.genOffset += before + 1;
    } else {
      await this.shoe.shuffle();
    }
    this.emit();
  }

  /** Monotonic generation across rebuilt shoes. */
  generation(): number {
    return this.genOffset + this.shoe.generation;
  }

  markRoundStart(): void {
    this.shoe.markRoundStart?.();
  }

  /** F8 "Try online again": the next new shoe uses the card server again. */
  tryOnlineAgain(): void {
    if (this.opts.mode === "api") this.fellBack = false;
  }
}
