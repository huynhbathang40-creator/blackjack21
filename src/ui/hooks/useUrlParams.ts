import { shoeParamsFromSearch, type ShoeParams } from "../../shoe/createShoe";

let cached: ShoeParams | null = null;

/** Reads `?shoe=local&seed=42` once at startup (overview §6). */
export function getUrlParams(): ShoeParams {
  if (!cached) cached = shoeParamsFromSearch(typeof location === "undefined" ? "" : location.search);
  return cached;
}

/** Non-test seeds come from crypto (Math.random is banned). */
export function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!;
}
