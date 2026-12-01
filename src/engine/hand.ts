import { type Card, hardPoints, isAce, rankOf } from "./cards";

export interface HandValue {
  readonly total: number; // best total <= 21 if possible, else the hard (busted) total
  readonly soft: boolean; // an ace is still counted as 11
}

export function handValue(cards: readonly Card[]): HandValue {
  let total = 0;
  let hasAce = false;
  for (const c of cards) {
    total += hardPoints(c);
    if (c.value === "ACE") hasAce = true;
  }
  // At most one ace can ever count as 11.
  if (hasAce && total + 10 <= 21) return { total: total + 10, soft: true };
  return { total, soft: false };
}

export function isBusted(cards: readonly Card[]): boolean {
  return handValue(cards).total > 21;
}

/** Two cards, A + ten-value, and NOT from a split. */
export function isBlackjack(cards: readonly Card[], fromSplit: boolean): boolean {
  if (fromSplit || cards.length !== 2) return false;
  const [a, b] = cards as readonly [Card, Card];
  return (isAce(a) && hardPoints(b) === 10) || (isAce(b) && hardPoints(a) === 10);
}

/** Two cards of the same Rank (ten-values pair with each other: K,Q is "10,10"). */
export function isPair(cards: readonly Card[]): boolean {
  if (cards.length !== 2) return false;
  const [a, b] = cards as readonly [Card, Card];
  return rankOf(a) === rankOf(b);
}
