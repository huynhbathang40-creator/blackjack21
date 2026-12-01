import { ApiShoe } from "./ApiShoe";
import type { ApiClientOptions } from "./apiClient";
import { FallbackShoe } from "./FallbackShoe";
import { LocalShoe } from "./LocalShoe";
import type { Shoe, ShoeError } from "./types";

export type ShoeMode = "api" | "local";

export interface CreateShoeOptions {
  readonly decks: number;
  readonly mode: ShoeMode;
  readonly seed: number;
  readonly onFallback: (reason: ShoeError) => void;
  /** Test/advanced injection, passed to ApiShoe. */
  readonly api?: ApiClientOptions & { readonly storage?: Storage | null };
}

/**
 * api   → FallbackShoe(ApiShoe → LocalShoe(seed))
 * local → LocalShoe(seed); no network calls at all.
 */
export function createShoe(opts: CreateShoeOptions): Shoe {
  const { decks, seed } = opts;
  if (opts.mode === "local") return new LocalShoe({ decks, seed });
  return new FallbackShoe({
    decks,
    primary: ApiShoe.create({ ...opts.api, decks }),
    fallback: () => new LocalShoe({ decks, seed }),
    onFallback: opts.onFallback,
  });
}

export interface ShoeParams {
  readonly mode: ShoeMode;
  /** Explicit seed from the URL, or null (caller generates one with crypto.getRandomValues). */
  readonly seed: number | null;
}

/**
 * Reads `?shoe=api|local&seed=N` (overview §6). seed must be an unsigned 32-bit integer;
 * anything else is ignored. A seed alone does not switch to the local shoe.
 */
export function shoeParamsFromSearch(search: string): ShoeParams {
  const params = new URLSearchParams(search);
  const mode: ShoeMode = params.get("shoe") === "local" ? "local" : "api";
  const raw = params.get("seed");
  let seed: number | null = null;
  if (raw !== null && /^\d+$/.test(raw)) {
    const n = Number(raw);
    if (Number.isSafeInteger(n) && n <= 0xffffffff) seed = n;
  }
  return { mode, seed };
}
