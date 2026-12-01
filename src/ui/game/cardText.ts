import { handValue, type Card, type CardValue, type Suit } from "../../engine";

const VALUE_NAME: Readonly<Record<CardValue, string>> = {
  "2": "2", "3": "3", "4": "4", "5": "5", "6": "6", "7": "7", "8": "8", "9": "9", "10": "10",
  JACK: "Jack", QUEEN: "Queen", KING: "King", ACE: "Ace",
};

const VALUE_SHORT: Readonly<Record<CardValue, string>> = {
  "2": "2", "3": "3", "4": "4", "5": "5", "6": "6", "7": "7", "8": "8", "9": "9", "10": "10",
  JACK: "J", QUEEN: "Q", KING: "K", ACE: "A",
};

/** Text presentation selector so iOS doesn't render emoji suits. */
const SUIT_GLYPH: Readonly<Record<Suit, string>> = {
  SPADES: "♠︎",
  HEARTS: "♥︎",
  DIAMONDS: "♦︎",
  CLUBS: "♣︎",
};

/** "10 of spades", "Ace of hearts" (Juniper: alt text and announcements). */
export function cardName(card: Card): string {
  return `${VALUE_NAME[card.value]} of ${card.suit.toLowerCase()}`;
}

/** Rank as spoken in short announcements: "8", "Ace", "King". */
export function rankName(card: Card): string {
  return VALUE_NAME[card.value];
}

export function rankShort(card: Card): string {
  return VALUE_SHORT[card.value];
}

export function suitGlyph(suit: Suit): string {
  return SUIT_GLYPH[suit];
}

export function isRedSuit(suit: Suit): boolean {
  return suit === "HEARTS" || suit === "DIAMONDS";
}

/** "soft 17" / "17". */
export function totalText(cards: readonly Card[]): string {
  const v = handValue(cards);
  return v.soft && v.total < 21 ? `soft ${v.total}` : String(v.total);
}

/** Visual pill text: soft shown as "7 / 17" (Lumen), else the total. */
export function totalPill(cards: readonly Card[]): string {
  const v = handValue(cards);
  if (v.soft && v.total < 21) return `${v.total - 10} / ${v.total}`;
  return String(v.total);
}

/** "8 and 8" / "Ace, 6 and 2". */
export function listRanks(cards: readonly Card[]): string {
  const names = cards.map(rankName);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
