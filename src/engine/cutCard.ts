/**
 * Cut-card check between rounds (rules-spec §5): reshuffle when cards dealt reach
 * ceil(totalCards × penetration). 6 decks at 0.75 → 234 of 312.
 */
export function cutCardPosition(totalCards: number, penetration: number): number {
  // Small epsilon so float noise (e.g. 0.7 × 100 = 70.00000000000001) does not push the cut a card later.
  return Math.ceil(totalCards * penetration - 1e-9);
}

export function needsReshuffle(remaining: number, totalCards: number, penetration: number): boolean {
  return totalCards - remaining >= cutCardPosition(totalCards, penetration);
}
