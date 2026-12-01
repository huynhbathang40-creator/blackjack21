export type CardValue =
  | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10"
  | "JACK" | "QUEEN" | "KING" | "ACE";
export type Suit = "SPADES" | "DIAMONDS" | "CLUBS" | "HEARTS";

/** Same shape as the Deck of Cards API card (extra API fields are dropped). */
export interface Card {
  readonly code: string; // "0H" = ten of hearts; an ID only, never parsed for rank
  readonly value: CardValue;
  readonly suit: Suit;
  readonly image?: string; // API image URL; absent is fine, UI must not depend on it
}

/** Blackjack rank: ten-value cards collapse to "10". */
export type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10";

/** Same order as the strategy chart up-cards. */
export const RANKS: readonly Rank[] = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "A"];
export const SUITS: readonly Suit[] = ["SPADES", "DIAMONDS", "CLUBS", "HEARTS"];
export const VALUES: readonly CardValue[] = [
  "ACE", "2", "3", "4", "5", "6", "7", "8", "9", "10", "JACK", "QUEEN", "KING",
];

const RANK_OF: Readonly<Record<CardValue, Rank>> = {
  "2": "2", "3": "3", "4": "4", "5": "5", "6": "6", "7": "7", "8": "8", "9": "9",
  "10": "10", JACK: "10", QUEEN: "10", KING: "10", ACE: "A",
};

/** Points with the ace as 1 (hard). */
const HARD_POINTS: Readonly<Record<CardValue, number>> = {
  "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
  "10": 10, JACK: 10, QUEEN: 10, KING: 10, ACE: 1,
};

export function isCardValue(v: unknown): v is CardValue {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(RANK_OF, v);
}

export function isSuit(v: unknown): v is Suit {
  return v === "SPADES" || v === "DIAMONDS" || v === "CLUBS" || v === "HEARTS";
}

export function rankOf(card: Card): Rank {
  return RANK_OF[card.value];
}

/** A -> 11, "10" -> 10, else the number. */
export function cardPoints(rank: Rank): number {
  return rank === "A" ? 11 : Number(rank);
}

/** Hard points of a card (ace = 1). Internal fast path for hand totals. */
export function hardPoints(card: Card): number {
  return HARD_POINTS[card.value];
}

export function isTenValue(card: Card): boolean {
  return HARD_POINTS[card.value] === 10;
}

export function isAce(card: Card): boolean {
  return card.value === "ACE";
}

const CODE_RANK: Readonly<Record<CardValue, string>> = {
  "2": "2", "3": "3", "4": "4", "5": "5", "6": "6", "7": "7", "8": "8", "9": "9",
  "10": "0", JACK: "J", QUEEN: "Q", KING: "K", ACE: "A",
};

/** Builds a card in API format (ten = code "0"). No image: the shoe adds it. */
export function makeCard(value: CardValue, suit: Suit = "SPADES"): Card {
  return { code: `${CODE_RANK[value]}${suit[0]}`, value, suit };
}
