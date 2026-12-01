import { needsReshuffle } from "../engine/cutCard";
import type { Shoe, SyncShoe } from "./types";

/** The parts of a shoe the between-rounds check needs (Shoe or SyncShoe). */
export interface RoundShoe {
  readonly totalCards: number;
  readonly midRoundReshuffle?: boolean;
  remaining(): number;
  markRoundStart?(): void;
}

/**
 * Between-rounds check shared by the simulator and the Play table (BUG-001), so they cannot drift:
 * reshuffle fully when the cut card is reached OR when the last round needed an emergency
 * mid-round reshuffle (rules-spec §5, edge case 60). Must be read before markRoundStart(),
 * which clears the mid-round flag.
 */
export function roundNeedsFullShuffle(shoe: RoundShoe, penetration: number): boolean {
  return shoe.midRoundReshuffle === true || needsReshuffle(shoe.remaining(), shoe.totalCards, penetration);
}

/**
 * Synchronous version for the simulation hot loop: shuffle if needed (then `onReshuffle`, e.g. reset
 * the count), then mark the round start.
 */
export function prepareRoundSync(
  shoe: SyncShoe & RoundShoe,
  penetration: number,
  onReshuffle?: () => void,
): { readonly reshuffled: boolean } {
  const reshuffled = roundNeedsFullShuffle(shoe, penetration);
  if (reshuffled) {
    shoe.shuffleSync();
    onReshuffle?.();
  }
  shoe.markRoundStart?.();
  return { reshuffled };
}

/** Async version for the Play table (ApiShoe / FallbackShoe / LocalShoe). */
export async function prepareRound(shoe: Shoe, penetration: number, force = false): Promise<{ readonly reshuffled: boolean }> {
  const reshuffled = force || roundNeedsFullShuffle(shoe, penetration);
  if (reshuffled) await shoe.shuffle();
  shoe.markRoundStart?.();
  return { reshuffled };
}
