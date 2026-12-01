import { handValue, type Hand, type HandResult, type RoundState } from "../../engine";
import { formatNumber, formatSigned, formatUnits } from "../../lib/format";
import { cardName, listRanks, rankName, totalText } from "./cardText";

function handLabel(state: RoundState, index: number): string {
  const n = state.player.hands.length;
  return n > 1 ? `Hand ${index + 1} of ${n}` : "";
}

function dealerTotalText(state: RoundState): string {
  const v = handValue(state.dealer.cards);
  return `Dealer has ${v.soft && v.total < 21 ? `soft ${v.total}` : v.total}`;
}

const OUTCOME_VERB: Readonly<Record<HandResult["outcome"], string>> = {
  blackjack: "has blackjack, wins",
  win: "wins",
  push: "pushes",
  loss: "loses",
  bust: "busts, loses",
  surrender: "surrendered, loses",
};

const OUTCOME_VERB_YOU: Readonly<Record<HandResult["outcome"], string>> = {
  blackjack: "have blackjack, win",
  win: "win",
  push: "push",
  loss: "lose",
  bust: "bust, lose",
  surrender: "surrendered, lose",
};

/** One summary for settlement (MI-07): "Hand 1 wins 2. Hand 2 loses 1. Net +1. Bankroll 1,004 units." */
export function settlementMessage(state: RoundState): string {
  const r = state.result;
  if (!r) return "";
  const parts: string[] = [];
  if (r.dealerBlackjack) parts.push("Dealer has blackjack.");
  const multi = r.hands.length > 1;
  r.hands.forEach((h, i) => {
    if (!multi && h.outcome === "blackjack") {
      parts.push(`Blackjack! You win ${formatUnits(h.net)}.`);
      return;
    }
    const who = multi ? `Hand ${i + 1}` : "You";
    const verb = multi ? OUTCOME_VERB[h.outcome] : OUTCOME_VERB_YOU[h.outcome];
    const amount = h.outcome === "push" ? "" : ` ${formatNumber(Math.abs(h.net))}`;
    parts.push(`${who} ${verb}${amount}.`);
  });
  if (r.insurance) {
    parts.push(r.insurance.net > 0 ? `Insurance pays ${formatNumber(r.insurance.net)}.` : `Insurance lost ${formatNumber(-r.insurance.net)}.`);
  }
  if (multi || r.insurance) parts.push(`Net ${formatSigned(r.net)}.`);
  if (state.bankroll !== null) parts.push(`Bankroll ${formatUnits(state.bankroll)}.`);
  return parts.join(" ");
}

function initialDealMessage(next: RoundState): string {
  const hand = next.player.hands[0];
  const up = next.dealer.cards[0];
  if (!hand || !up) return "";
  const parts = [`You have ${listRanks(hand.cards)}, ${totalText(hand.cards)}.`, `Dealer shows ${rankName(up)}.`];
  if (next.phase === "insurance") {
    const isBj = hand.cards.length === 2 && handValue(hand.cards).total === 21;
    parts.push(
      isBj
        ? "Even money? Y for yes, N for no."
        : `Take insurance for ${formatUnits(next.bet / 2)}? Y for yes, N for no.`,
    );
  }
  return parts.join(" ");
}

function playerCardMessage(prev: RoundState, next: RoundState): string {
  const idx = prev.player.activeHandIndex;
  const hand: Hand | undefined = next.player.hands[idx];
  const card = hand?.cards.at(-1);
  if (!hand || !card) return "";
  const label = handLabel(next, idx);
  const total = handValue(hand.cards).total;
  const tail = total > 21 ? " Bust." : "";
  return `${label ? `${label}: ` : ""}You draw ${rankName(card)}, ${totalText(hand.cards)}.${tail}`;
}

function splitMessage(next: RoundState): string {
  const i = next.player.activeHandIndex;
  const h = next.player.hands[i];
  if (!h) return "Split.";
  const [first, second] = h.cards;
  const aces = h.splitAces ? " Split aces get one card each." : "";
  if (!first || !second) return `Split.${aces}`;
  return `Split.${aces} Playing hand ${i + 1} of ${next.player.hands.length}: ${rankName(first)}, dealt ${rankName(second)}, ${totalText(h.cards)}.`;
}

/**
 * Screen-reader text for a state transition (Juniper's SR lines). One message per event,
 * never per frame. Returns "" when nothing worth announcing happened.
 */
export function describeTransition(prev: RoundState, next: RoundState): string {
  const out: string[] = [];
  const drew = prev.pendingDraw !== null && next.pendingDraw !== prev.pendingDraw;

  if (drew && prev.pendingDraw?.target === "initial") out.push(initialDealMessage(next));
  if (drew && prev.pendingDraw?.target === "player") out.push(playerCardMessage(prev, next));
  if (drew && prev.pendingDraw?.target === "split") out.push(splitMessage(next));

  // Active hand moved on (after stand/bust/double) while still in the player's turn.
  if (
    next.phase === "playerTurn" &&
    prev.phase === "playerTurn" &&
    next.player.hands.length > 1 &&
    next.player.activeHandIndex !== prev.player.activeHandIndex &&
    prev.pendingDraw?.target !== "split"
  ) {
    const i = next.player.activeHandIndex;
    const h = next.player.hands[i]!;
    out.push(`Hand ${i + 1} of ${next.player.hands.length}: ${listRanks(h.cards)}, ${totalText(h.cards)}.`);
  }

  if (prev.phase === "insurance" && next.phase !== "insurance" && next.dealer.peeked && !next.dealer.holeRevealed) {
    out.push("No dealer blackjack.");
  } else if (prev.phase === "dealing" && next.phase === "playerTurn" && next.dealer.peeked) {
    out.push("No dealer blackjack.");
  }

  const hole = next.dealer.cards[1];
  if (!prev.dealer.holeRevealed && next.dealer.holeRevealed && hole && prev.phase !== "dealing") {
    const twoCard = { ...next, dealer: { ...next.dealer, cards: next.dealer.cards.slice(0, 2) } };
    out.push(`Dealer reveals ${cardName(hole)}. ${dealerTotalText(twoCard)}.`);
  }
  if (drew && prev.pendingDraw?.target === "dealer") {
    const c = next.dealer.cards.at(-1);
    if (c) out.push(`Dealer draws ${rankName(c)}, ${handValue(next.dealer.cards).total}.${handValue(next.dealer.cards).total > 21 ? " Dealer busts." : ""}`);
  }

  if (next.phase === "roundOver" && prev.phase !== "roundOver") out.push(settlementMessage(next));
  return out.filter(Boolean).join(" ");
}
