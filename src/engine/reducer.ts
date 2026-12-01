import { isAce, isTenValue, type Card } from "./cards";
import { dealerShouldHit } from "./dealer";
import { handValue, isBlackjack } from "./hand";
import { activeHand, legalActions } from "./legal";
import { returnedToBankroll, settleRound } from "./settle";
import {
  EMPTY_DEALER,
  NO_INSURANCE,
  type GameEvent,
  type Hand,
  type HandStatus,
  type RoundState,
} from "./types";

function reject(state: RoundState, event: GameEvent["type"], reason: string): RoundState {
  return { ...state, lastError: { event, reason } };
}

function replaceHand(hands: readonly Hand[], index: number, hand: Hand): Hand[] {
  const out = hands.slice();
  out[index] = hand;
  return out;
}

/** Status after a card lands on a hand that was playing. */
function statusAfterCard(hand: Hand): HandStatus {
  const { total } = handValue(hand.cards);
  if (total > 21) return "busted";
  if (hand.doubled) return "doubled";
  if (total === 21) return "stood"; // 21 stands automatically
  return "playing";
}

function settle(state: RoundState): RoundState {
  const s: RoundState = {
    ...state,
    dealer: { ...state.dealer, holeRevealed: true },
    pendingDraw: null,
  };
  const result = settleRound(s);
  return {
    ...s,
    phase: "roundOver",
    result,
    bankroll: s.bankroll === null ? null : s.bankroll + returnedToBankroll(result),
  };
}

function enterDealerTurn(state: RoundState): RoundState {
  const s: RoundState = {
    ...state,
    phase: "dealerTurn",
    dealer: { ...state.dealer, holeRevealed: true },
    pendingDraw: null,
  };
  const anyLive = s.player.hands.some(
    (h) => h.status !== "busted" && h.status !== "surrendered" && h.status !== "blackjack",
  );
  if (anyLive && dealerShouldHit(s.dealer.cards, s.rules)) {
    return { ...s, pendingDraw: { count: 1, target: "dealer" } };
  }
  return settle(s);
}

/** Next playing hand becomes active; none left → dealer turn. */
function advance(state: RoundState): RoundState {
  const next = state.player.hands.findIndex((h) => h.status === "playing");
  if (next === -1) return enterDealerTurn(state);
  return { ...state, phase: "playerTurn", player: { ...state.player, activeHandIndex: next } };
}

function peek(state: RoundState): RoundState {
  const [up, hole] = state.dealer.cards as readonly [Card, Card];
  const hand = state.player.hands[0]!;
  const playerBj = isBlackjack(hand.cards, false);
  const withBjStatus: RoundState = playerBj
    ? { ...state, player: { ...state.player, hands: [{ ...hand, status: "blackjack" }] } }
    : state;

  if (state.rules.dealerPeek && (isAce(up) || isTenValue(up))) {
    const peeked: RoundState = { ...withBjStatus, dealer: { ...withBjStatus.dealer, peeked: true } };
    if (isBlackjack([up, hole], false)) return settle(peeked);
    if (playerBj) return settle(peeked);
    return { ...peeked, phase: "playerTurn", player: { ...peeked.player, activeHandIndex: 0 } };
  }
  if (playerBj) return settle(withBjStatus);
  return { ...state, phase: "playerTurn", player: { ...state.player, activeHandIndex: 0 } };
}

function afterDeal(state: RoundState): RoundState {
  const up = state.dealer.cards[0]!;
  if (isAce(up) && state.rules.insurance) {
    return { ...state, phase: "insurance", insurance: { offered: true, taken: false, bet: 0 } };
  }
  return peek(state);
}

function applyCards(state: RoundState, cards: readonly Card[]): RoundState {
  const pd = state.pendingDraw!;
  const s: RoundState = { ...state, pendingDraw: null };
  switch (pd.target) {
    case "initial": {
      const [p1, up, p2, hole] = cards as readonly [Card, Card, Card, Card];
      const hand = s.player.hands[0]!;
      return afterDeal({
        ...s,
        player: { hands: [{ ...hand, cards: [p1, p2] }], activeHandIndex: 0 },
        dealer: { cards: [up, hole], holeRevealed: false, peeked: false },
      });
    }
    case "player": {
      const idx = s.player.activeHandIndex;
      const hand = s.player.hands[idx]!;
      const withCard: Hand = { ...hand, cards: [...hand.cards, cards[0]!] };
      const updated: Hand = { ...withCard, status: statusAfterCard(withCard) };
      const next: RoundState = {
        ...s,
        player: { ...s.player, hands: replaceHand(s.player.hands, idx, updated) },
      };
      return updated.status === "playing" ? next : advance(next);
    }
    case "split": {
      const idx = s.player.activeHandIndex;
      const hands = s.player.hands.slice();
      for (let k = 0; k < 2; k++) {
        const h = hands[idx + k]!;
        const withCard: Hand = { ...h, cards: [...h.cards, cards[k]!] };
        let status: HandStatus = statusAfterCard(withCard);
        if (withCard.splitAces && !s.rules.hitSplitAces) status = "stood";
        hands[idx + k] = { ...withCard, status };
      }
      const next: RoundState = { ...s, player: { ...s.player, hands } };
      return hands[idx]!.status === "playing" ? next : advance(next);
    }
    case "dealer": {
      const dealerCards = [...s.dealer.cards, cards[0]!];
      const next: RoundState = { ...s, dealer: { ...s.dealer, cards: dealerCards } };
      if (dealerShouldHit(dealerCards, s.rules)) {
        return { ...next, pendingDraw: { count: 1, target: "dealer" } };
      }
      return settle(next);
    }
  }
}

/** Pure round reducer (interfaces §5). Never draws: sets pendingDraw and waits for CARDS_DRAWN. */
export function roundReducer(state: RoundState, event: GameEvent): RoundState {
  if (event.type === "CARDS_DRAWN") {
    if (state.pendingDraw === null) return reject(state, event.type, "No draw pending");
    if (event.cards.length !== state.pendingDraw.count) {
      return reject(state, event.type, `Expected ${state.pendingDraw.count} cards, got ${event.cards.length}`);
    }
    return applyCards({ ...state, lastError: null }, event.cards);
  }

  if (!legalActions(state).includes(event.type)) {
    return reject(state, event.type, `${event.type} is not allowed in phase ${state.phase}`);
  }
  const s: RoundState = state.lastError === null ? state : { ...state, lastError: null };

  switch (event.type) {
    case "SET_RULES":
      return { ...s, rules: event.rules };
    case "SET_BANKROLL":
      return { ...s, bankroll: event.bankroll };
    case "PLACE_BET": {
      const a = event.amount;
      if (!Number.isInteger(a) || a < 1) return reject(state, event.type, "Bet must be a whole number of at least 1 unit");
      if (s.bankroll !== null && a > s.bankroll) return reject(state, event.type, "Bet is larger than the bankroll");
      return { ...s, bet: a };
    }
    case "DEAL":
      return {
        ...s,
        phase: "dealing",
        bankroll: s.bankroll === null ? null : s.bankroll - s.bet,
        player: {
          hands: [{ id: 0, cards: [], bet: s.bet, status: "playing", fromSplit: false, doubled: false, splitAces: false }],
          activeHandIndex: 0,
        },
        dealer: EMPTY_DEALER,
        insurance: NO_INSURANCE,
        result: null,
        roundNumber: s.roundNumber + 1,
        pendingDraw: { count: 4, target: "initial" },
      };
    case "TAKE_INSURANCE": {
      const insBet = s.bet / 2;
      return peek({
        ...s,
        bankroll: s.bankroll === null ? null : s.bankroll - insBet,
        insurance: { offered: true, taken: true, bet: insBet },
      });
    }
    case "DECLINE_INSURANCE":
      return peek(s);
    case "HIT":
      return { ...s, pendingDraw: { count: 1, target: "player" } };
    case "STAND": {
      const idx = s.player.activeHandIndex;
      const hand = activeHand(s)!;
      return advance({
        ...s,
        player: { ...s.player, hands: replaceHand(s.player.hands, idx, { ...hand, status: "stood" }) },
      });
    }
    case "DOUBLE": {
      const idx = s.player.activeHandIndex;
      const hand = activeHand(s)!;
      return {
        ...s,
        bankroll: s.bankroll === null ? null : s.bankroll - hand.bet,
        player: {
          ...s.player,
          hands: replaceHand(s.player.hands, idx, { ...hand, bet: hand.bet * 2, doubled: true }),
        },
        pendingDraw: { count: 1, target: "player" },
      };
    }
    case "SPLIT": {
      const idx = s.player.activeHandIndex;
      const hand = activeHand(s)!;
      const [c1, c2] = hand.cards as readonly [Card, Card];
      const aces = isAce(c1);
      const nextId = Math.max(...s.player.hands.map((h) => h.id)) + 1;
      const left: Hand = { ...hand, cards: [c1], fromSplit: true, splitAces: aces, status: "playing" };
      const right: Hand = { ...left, id: nextId, cards: [c2] };
      const hands = s.player.hands.slice();
      hands.splice(idx, 1, left, right);
      return {
        ...s,
        bankroll: s.bankroll === null ? null : s.bankroll - hand.bet,
        player: { ...s.player, hands },
        pendingDraw: { count: 2, target: "split" },
      };
    }
    case "SURRENDER": {
      const idx = s.player.activeHandIndex;
      const hand = activeHand(s)!;
      return advance({
        ...s,
        player: { ...s.player, hands: replaceHand(s.player.hands, idx, { ...hand, status: "surrendered" }) },
      });
    }
    case "NEXT_ROUND":
      return {
        ...s,
        phase: "betting",
        player: { hands: [], activeHandIndex: 0 },
        dealer: EMPTY_DEALER,
        insurance: NO_INSURANCE,
        pendingDraw: null,
        result: null,
      };
  }
}
