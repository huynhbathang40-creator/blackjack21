import type { Card } from "./cards";
import { handValue } from "./hand";
import type { RulesConfig } from "./rules";

/** Dealer draws below 17, and on soft 17 under H17. */
export function dealerShouldHit(cards: readonly Card[], rules: RulesConfig): boolean {
  const { total, soft } = handValue(cards);
  return total < 17 || (total === 17 && soft && rules.dealerHitsSoft17);
}
