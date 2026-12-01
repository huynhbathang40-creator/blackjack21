import type { Card } from "../engine/cards";
import { ApiClient, type ApiClientOptions } from "./apiClient";
import { ShoeError, type Shoe } from "./types";

export const DECK_STORAGE_KEY = "bsl:v1:deck";

interface StoredDeck {
  readonly deckId: string;
  readonly decks: number;
}

function readStoredDeck(storage: Storage | null): StoredDeck | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(DECK_STORAGE_KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (typeof v === "object" && v !== null && typeof (v as StoredDeck).deckId === "string" && typeof (v as StoredDeck).decks === "number") {
      return v as StoredDeck;
    }
  } catch {
    // ignore: private mode / bad JSON
  }
  return null;
}

function writeStoredDeck(storage: Storage | null, value: StoredDeck): void {
  if (!storage) return;
  try {
    storage.setItem(DECK_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // ignore quota / private mode
  }
}

function defaultStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export interface ApiShoeOptions extends ApiClientOptions {
  readonly decks: number;
  readonly storage?: Storage | null;
}

/** Shoe backed by deckofcardsapi.com. Hands, discards and counts stay in app state (no piles). */
export class ApiShoe implements Shoe {
  readonly decks: number;
  readonly totalCards: number;
  readonly source = "api" as const;
  private readonly client: ApiClient;
  private readonly storage: Storage | null;
  private deckId: string;
  private left: number;
  private gen = 0;

  private constructor(decks: number, client: ApiClient, storage: Storage | null, deckId: string, remaining: number) {
    this.decks = decks;
    this.totalCards = decks * 52;
    this.client = client;
    this.storage = storage;
    this.deckId = deckId;
    this.left = remaining;
  }

  /**
   * Reuses a cached deck id when its deck count matches (validated, then fully reshuffled so the
   * count always starts at zero); otherwise creates a new shuffled shoe. Throws ShoeError.
   */
  static async create(opts: ApiShoeOptions): Promise<ApiShoe> {
    const client = new ApiClient(opts);
    const storage = opts.storage === undefined ? defaultStorage() : opts.storage;
    const stored = readStoredDeck(storage);
    if (stored && stored.decks === opts.decks) {
      try {
        await client.deckInfo(stored.deckId);
        const r = await client.reshuffle(stored.deckId);
        return new ApiShoe(opts.decks, client, storage, r.deckId, r.remaining);
      } catch (e) {
        if (!(e instanceof ShoeError) || e.kind !== "notFound") throw e;
        // expired: fall through to a new deck
      }
    }
    const r = await client.newShuffledDeck(opts.decks);
    writeStoredDeck(storage, { deckId: r.deckId, decks: opts.decks });
    return new ApiShoe(opts.decks, client, storage, r.deckId, r.remaining);
  }

  get generation(): number {
    return this.gen;
  }

  get id(): string {
    return this.deckId;
  }

  remaining(): number {
    return this.left;
  }

  async draw(count: number): Promise<Card[]> {
    // Emergency mid-round reshuffle: the API cannot leave table cards out (rules-spec §5).
    if (this.left < count) await this.shuffle();
    try {
      const r = await this.client.draw(this.deckId, count);
      this.left = r.remaining;
      return r.cards;
    } catch (e) {
      if (e instanceof ShoeError && e.kind === "notFound") {
        await this.recreate();
        const r = await this.client.draw(this.deckId, count);
        this.left = r.remaining;
        return r.cards;
      }
      throw e;
    }
  }

  async shuffle(): Promise<void> {
    try {
      const r = await this.client.reshuffle(this.deckId);
      this.left = r.remaining;
      this.gen++;
    } catch (e) {
      if (!(e instanceof ShoeError) || e.kind !== "notFound") throw e;
      await this.recreate();
    }
  }

  /** Deck expired (404): create a new one once and remember it. */
  private async recreate(): Promise<void> {
    const r = await this.client.newShuffledDeck(this.decks);
    this.deckId = r.deckId;
    this.left = r.remaining;
    this.gen++;
    writeStoredDeck(this.storage, { deckId: r.deckId, decks: this.decks });
  }
}
