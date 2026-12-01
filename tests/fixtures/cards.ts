import { makeCard, type Card, type CardValue, type Suit } from "../../src/engine/cards";
import { DEFAULT_RULES, type RulesConfig } from "../../src/engine/rules";
import { roundReducer } from "../../src/engine/reducer";
import { initialRoundState, type GameEvent, type RoundState } from "../../src/engine/types";
import type { SyncShoe } from "../../src/shoe/types";

/** Short card names as used in docs/blackjack/edge-cases.md: "A", "2".."10", "T" (=10), "J", "Q", "K". */
export type Short = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "T" | "J" | "Q" | "K";

const VALUE: Record<Short, CardValue> = {
  A: "ACE", "2": "2", "3": "3", "4": "4", "5": "5", "6": "6", "7": "7", "8": "8", "9": "9",
  "10": "10", T: "10", J: "JACK", Q: "QUEEN", K: "KING",
};
const SUIT_CYCLE: Suit[] = ["SPADES", "HEARTS", "CLUBS", "DIAMONDS"];
let suitIdx = 0;

export function card(s: Short, suit?: Suit): Card {
  return makeCard(VALUE[s], suit ?? SUIT_CYCLE[suitIdx++ % 4]!);
}

export function cards(...s: Short[]): Card[] {
  return s.map((x) => card(x));
}

/** A shoe that deals a fixed sequence (edge-cases order: P1, Dup, P2, Dhole, then hits). */
export class StackedShoe implements SyncShoe {
  readonly decks = 6;
  readonly totalCards = 312;
  generation = 0;
  private i = 0;
  constructor(private readonly seq: Card[]) {}
  remaining(): number {
    return this.seq.length - this.i;
  }
  drawSync(count: number): Card[] {
    if (this.i + count > this.seq.length) throw new Error(`Stacked shoe ran out (needed ${count}, had ${this.remaining()})`);
    const out = this.seq.slice(this.i, this.i + count);
    this.i += count;
    return out;
  }
  shuffleSync(): void {
    this.i = 0;
    this.generation++;
  }
}

/** Scenario driver: dispatches events and answers every pendingDraw from a stacked shoe. */
export class Table {
  state: RoundState;
  readonly shoe: StackedShoe;

  constructor(opts: { cards: Short[]; rules?: Partial<RulesConfig>; bet?: number; bankroll?: number | null }) {
    this.shoe = new StackedShoe(cards(...opts.cards));
    this.state = initialRoundState({ ...DEFAULT_RULES, ...opts.rules }, opts.bankroll === undefined ? 1000 : opts.bankroll, opts.bet ?? 1);
  }

  dispatch(event: GameEvent): this {
    this.state = roundReducer(this.state, event);
    while (this.state.pendingDraw) {
      this.state = roundReducer(this.state, { type: "CARDS_DRAWN", cards: this.shoe.drawSync(this.state.pendingDraw.count) });
    }
    return this;
  }

  deal(): this {
    return this.dispatch({ type: "DEAL" });
  }

  do(...types: ("HIT" | "STAND" | "DOUBLE" | "SPLIT" | "SURRENDER" | "TAKE_INSURANCE" | "DECLINE_INSURANCE")[]): this {
    for (const type of types) {
      this.dispatch({ type });
      if (this.state.lastError) throw new Error(`${type} rejected: ${this.state.lastError.reason}`);
    }
    return this;
  }

  get net(): number {
    if (!this.state.result) throw new Error(`Round not settled (phase ${this.state.phase})`);
    return this.state.result.net;
  }
}
