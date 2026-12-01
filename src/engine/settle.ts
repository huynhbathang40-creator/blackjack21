import { handValue, isBlackjack } from "./hand";
import type { HandResult, RoundResult, RoundState } from "./types";

export { dealerShouldHit } from "./dealer";

/**
 * Settles every hand against the dealer (rules-spec §4). Pure: reads state only.
 * Without peek, a dealer blackjack beats every non-blackjack hand for its full bet.
 */
export function settleRound(state: RoundState): RoundResult {
  const { rules, dealer, insurance } = state;
  const dealerBlackjack = isBlackjack(dealer.cards, false);
  const dealerTotal = handValue(dealer.cards).total;
  const dealerBusted = dealerTotal > 21;

  const hands: HandResult[] = state.player.hands.map((h) => {
    const base = { handId: h.id, bet: h.bet };
    if (h.status === "surrendered") return { ...base, outcome: "surrender", net: -h.bet / 2 };
    const playerTotal = handValue(h.cards).total;
    if (playerTotal > 21) return { ...base, outcome: "bust", net: -h.bet };
    if (isBlackjack(h.cards, h.fromSplit)) {
      return dealerBlackjack
        ? { ...base, outcome: "push", net: 0 }
        : { ...base, outcome: "blackjack", net: h.bet * rules.blackjackPayout };
    }
    if (dealerBlackjack) return { ...base, outcome: "loss", net: -h.bet };
    if (dealerBusted || playerTotal > dealerTotal) return { ...base, outcome: "win", net: h.bet };
    if (playerTotal === dealerTotal) return { ...base, outcome: "push", net: 0 };
    return { ...base, outcome: "loss", net: -h.bet };
  });

  const ins = insurance.taken
    ? { bet: insurance.bet, net: dealerBlackjack ? 2 * insurance.bet : -insurance.bet }
    : null;

  let net = ins ? ins.net : 0;
  let totalWagered = ins ? ins.bet : 0;
  for (const h of hands) {
    net += h.net;
    totalWagered += h.bet;
  }

  return {
    hands,
    insurance: ins,
    net,
    initialBet: state.bet,
    totalWagered,
    dealerTotal,
    dealerBlackjack,
    dealerBusted,
  };
}

/** Units returned to the bankroll at settlement: Σ(bet + net) per hand, plus 3× the insurance stake on a win. */
export function returnedToBankroll(result: RoundResult): number {
  let back = 0;
  for (const h of result.hands) back += h.bet + h.net;
  if (result.insurance && result.insurance.net > 0) back += result.insurance.bet + result.insurance.net;
  return back;
}
