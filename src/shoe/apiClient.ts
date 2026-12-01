import { isCardValue, isSuit, type Card } from "../engine/cards";
import { ShoeError } from "./types";

export const DEFAULT_API_BASE = "https://deckofcardsapi.com/api";

export interface ApiClientOptions {
  readonly baseUrl?: string;
  readonly fetchImpl?: typeof fetch;
  /** Retries after the first attempt, for network errors, timeouts and HTTP 5xx only. */
  readonly maxRetries?: number;
  readonly backoffMs?: readonly number[];
  readonly timeoutMs?: number;
  /** Total time budget per call across attempts (US-10: fall back within ~5 s). */
  readonly budgetMs?: number;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}

/** US-10 / Ace's ruling: 1 retry, 4 s timeout per request, fallback within ~5 s. */
export const API_DEFAULTS = { maxRetries: 1, backoffMs: [300], timeoutMs: 4000, budgetMs: 5000 } as const;
/** A retry is skipped when less than this is left of the budget. */
const MIN_ATTEMPT_MS = 500;

export interface DeckResponse {
  readonly deckId: string;
  readonly remaining: number;
}

export interface DrawResponse extends DeckResponse {
  readonly cards: Card[];
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function parseCard(raw: unknown): Card {
  if (!isRecord(raw) || typeof raw.code !== "string" || !isCardValue(raw.value) || !isSuit(raw.suit)) {
    throw new ShoeError("invalidResponse", "Card in API response has an unexpected shape");
  }
  const card: Card = { code: raw.code, value: raw.value, suit: raw.suit };
  return typeof raw.image === "string" ? { ...card, image: raw.image } : card;
}

/** Thin fetch wrapper: timeout per request, bounded retries with backoff, `success` checks. */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly maxRetries: number;
  private readonly backoffMs: readonly number[];
  private readonly timeoutMs: number;
  private readonly budgetMs: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;

  constructor(opts: ApiClientOptions = {}) {
    this.baseUrl = (opts.baseUrl ?? DEFAULT_API_BASE).replace(/\/+$/, "");
    this.fetchImpl = opts.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
    this.maxRetries = opts.maxRetries ?? API_DEFAULTS.maxRetries;
    this.backoffMs = opts.backoffMs ?? API_DEFAULTS.backoffMs;
    this.timeoutMs = opts.timeoutMs ?? API_DEFAULTS.timeoutMs;
    this.budgetMs = opts.budgetMs ?? API_DEFAULTS.budgetMs;
    this.sleep = opts.sleep ?? defaultSleep;
    this.now = opts.now ?? (() => Date.now());
  }

  newShuffledDeck(decks: number): Promise<DeckResponse> {
    return this.get(`/deck/new/shuffle/?deck_count=${decks}`).then((j) => this.deckFields(j));
  }

  /** Validates a stored deck id. Throws ShoeError("notFound") when expired. */
  deckInfo(deckId: string): Promise<DeckResponse> {
    return this.get(`/deck/${encodeURIComponent(deckId)}/`).then((j) => this.deckFields(j));
  }

  /** Full reset: all cards back into the shoe, shuffled. */
  reshuffle(deckId: string): Promise<DeckResponse> {
    return this.get(`/deck/${encodeURIComponent(deckId)}/shuffle/`).then((j) => this.deckFields(j));
  }

  async draw(deckId: string, count: number): Promise<DrawResponse> {
    const json = await this.get(`/deck/${encodeURIComponent(deckId)}/draw/?count=${count}`, { allowFailure: true });
    if (!isRecord(json)) throw new ShoeError("invalidResponse", "Draw response is not an object");
    const cards = Array.isArray(json.cards) ? json.cards.map(parseCard) : [];
    if (json.success !== true || cards.length !== count) {
      // Over-draw: success false AND the remaining cards are dealt anyway. The caller must not use them.
      throw new ShoeError(
        "api",
        typeof json.error === "string" ? json.error : `Draw returned ${cards.length} of ${count} cards`,
        { partialCards: cards },
      );
    }
    return { ...this.deckFields(json), cards };
  }

  private deckFields(json: unknown): DeckResponse {
    if (!isRecord(json) || typeof json.deck_id !== "string") {
      throw new ShoeError("invalidResponse", "Response has no deck_id");
    }
    const remaining = Number(json.remaining);
    if (!Number.isFinite(remaining) || remaining < 0) {
      throw new ShoeError("invalidResponse", "Response has no valid remaining count");
    }
    return { deckId: json.deck_id, remaining };
  }

  private async get(path: string, opts: { allowFailure?: boolean } = {}): Promise<unknown> {
    let lastError: ShoeError | null = null;
    const start = this.now();
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      if (attempt > 0) {
        const wait = this.backoffMs[attempt - 1] ?? this.backoffMs.at(-1) ?? 0;
        if (this.budgetMs - (this.now() - start) - wait < MIN_ATTEMPT_MS) break;
        await this.sleep(wait);
      }
      const left = this.budgetMs - (this.now() - start);
      try {
        return await this.once(path, opts.allowFailure ?? false, Math.max(1, Math.min(this.timeoutMs, left)));
      } catch (e) {
        const err = e instanceof ShoeError ? e : new ShoeError("network", String(e), e);
        const retryable = err.kind === "network" || err.kind === "timeout";
        if (!retryable) throw err;
        lastError = err;
      }
    }
    throw lastError ?? new ShoeError("network", "Request failed");
  }

  private async once(path: string, allowFailure: boolean, timeoutMs: number): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.baseUrl}${path}`, { signal: controller.signal });
    } catch (e) {
      if (controller.signal.aborted) throw new ShoeError("timeout", `Request timed out after ${timeoutMs} ms`, e);
      throw new ShoeError("network", "Network error", e);
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 404) throw new ShoeError("notFound", "Deck ID does not exist.");
    if (res.status >= 500) throw new ShoeError("network", `Server error ${res.status}`);
    let json: unknown;
    try {
      json = await res.json();
    } catch (e) {
      throw new ShoeError("invalidResponse", "Response is not JSON", e);
    }
    if (!res.ok) throw new ShoeError("api", `HTTP ${res.status}`);
    if (!allowFailure && (!isRecord(json) || json.success !== true)) {
      const msg = isRecord(json) && typeof json.error === "string" ? json.error : "API reported failure";
      throw new ShoeError("api", msg);
    }
    return json;
  }
}
