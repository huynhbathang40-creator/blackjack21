import type { Card } from "./cards";
import type { RoundState } from "./types";

/** All face-up cards: every player card, dealer cards except the hole card until it is revealed. */
export function visibleCards(state: RoundState): readonly Card[] {
  const out: Card[] = [];
  for (const h of state.player.hands) out.push(...h.cards);
  state.dealer.cards.forEach((c, i) => {
    if (i !== 1 || state.dealer.holeRevealed) out.push(c);
  });
  return out;
}
