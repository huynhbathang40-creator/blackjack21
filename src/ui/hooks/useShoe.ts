import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ShoeError } from "../../shoe";
import { ShoeManager, type ShoeInfo } from "../game/ShoeManager";
import { getUrlParams, randomSeed } from "./useUrlParams";

/** One ShoeManager per table; React re-renders whenever the shoe's remaining/generation/source change. */
export function useShoe(initialDecks: number, onFallback: (reason: ShoeError) => void): { manager: ShoeManager; info: ShoeInfo } {
  const cb = useRef(onFallback);
  useEffect(() => {
    cb.current = onFallback;
  });
  const [manager] = useState(() => {
    const { mode, seed } = getUrlParams();
    return new ShoeManager({ decks: initialDecks, mode, seed, randomSeed, onFallback: (r) => cb.current(r) });
  });
  const info = useSyncExternalStore(manager.subscribe, manager.getSnapshot);
  return { manager, info };
}
