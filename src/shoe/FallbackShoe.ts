import type { Card } from "../engine/cards";
import { ShoeError, type Shoe, type ShoeSource } from "./types";

export interface FallbackShoeOptions {
  /** Needed so totalCards/remaining() are known before the primary shoe resolves. */
  readonly decks: number;
  readonly primary: Promise<Shoe>;
  readonly fallback: () => Shoe;
  readonly onFallback: (reason: ShoeError) => void;
  /** Swap to the fallback if the primary is not ready within this time (US-10: ~5 s). 0 = no deadline. */
  readonly readyTimeoutMs?: number;
}

export const DEFAULT_READY_TIMEOUT_MS = 5000;

function toShoeError(e: unknown): ShoeError {
  return e instanceof ShoeError ? e : new ShoeError("network", e instanceof Error ? e.message : String(e), e);
}

/**
 * Serves from the primary (ApiShoe) and swaps permanently to the fallback (LocalShoe) on the
 * first failure: no flapping back. onFallback fires once. generation increments on the swap.
 */
export class FallbackShoe implements Shoe {
  readonly decks: number;
  readonly totalCards: number;
  private readonly fallbackFactory: () => Shoe;
  private readonly onFallback: (reason: ShoeError) => void;
  private readonly ready: Promise<void>;
  private delegate: Shoe | null = null;
  private swapped = false;
  private genOffset = 0;

  constructor(opts: FallbackShoeOptions) {
    this.decks = opts.decks;
    this.totalCards = opts.decks * 52;
    this.fallbackFactory = opts.fallback;
    this.onFallback = opts.onFallback;
    const settled = opts.primary.then(
      (shoe) => {
        if (!this.swapped) this.delegate = shoe;
      },
      (e: unknown) => this.swap(toShoeError(e)),
    );
    const limit = opts.readyTimeoutMs ?? DEFAULT_READY_TIMEOUT_MS;
    if (limit > 0) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const deadline = new Promise<void>((resolve) => {
        timer = setTimeout(() => {
          this.swap(new ShoeError("timeout", `Card server not ready after ${limit} ms`));
          resolve();
        }, limit);
      });
      this.ready = Promise.race([settled.finally(() => clearTimeout(timer)), deadline]);
    } else {
      this.ready = settled;
    }
  }

  get source(): ShoeSource {
    return this.delegate?.source ?? "api";
  }

  get generation(): number {
    return this.genOffset + (this.delegate?.generation ?? 0);
  }

  /** True once serving from the fallback. */
  get isFallback(): boolean {
    return this.swapped;
  }

  /** Resolves when the primary is ready or the swap has happened. */
  whenReady(): Promise<void> {
    return this.ready;
  }

  remaining(): number {
    return this.delegate?.remaining() ?? this.totalCards;
  }

  get midRoundReshuffle(): boolean {
    return this.delegate?.midRoundReshuffle ?? false;
  }

  markRoundStart(): void {
    this.delegate?.markRoundStart?.();
  }

  async draw(count: number): Promise<Card[]> {
    await this.ready;
    try {
      return await this.delegate!.draw(count);
    } catch (e) {
      if (this.swapped || !(e instanceof ShoeError)) throw e;
      this.swap(e);
      return this.delegate!.draw(count);
    }
  }

  async shuffle(): Promise<void> {
    await this.ready;
    try {
      await this.delegate!.shuffle();
    } catch (e) {
      if (this.swapped || !(e instanceof ShoeError)) throw e;
      this.swap(e); // the new local shoe starts freshly shuffled
    }
  }

  private swap(reason: ShoeError): void {
    if (this.swapped) return;
    const before = this.generation;
    this.swapped = true;
    const local = this.fallbackFactory();
    this.delegate = local;
    this.genOffset = before + 1 - local.generation;
    this.onFallback(reason);
  }
}
