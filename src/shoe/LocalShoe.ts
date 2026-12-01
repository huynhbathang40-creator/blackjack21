import type { Card } from "../engine/cards";
import { buildCards } from "./deck";
import { mulberry32, shuffleInPlace } from "./rng";
import type { Shoe, SyncShoe } from "./types";

/**
 * Seeded local shoe. One PRNG for the whole session, so a seed reproduces every shuffle.
 * Order: cards[0..pos) are dealt (discard tray + table), cards[pos..] are still in the shoe.
 */
export class LocalShoe implements Shoe, SyncShoe {
  readonly decks: number;
  readonly totalCards: number;
  readonly seed: number;
  readonly source = "local" as const;
  private readonly rand: () => number;
  private cards: Card[];
  private pos = 0;
  private roundStart = 0;
  private gen = 0;
  private midRound = false;

  constructor(opts: { decks: number; seed: number }) {
    this.decks = opts.decks;
    this.totalCards = opts.decks * 52;
    this.seed = opts.seed >>> 0;
    this.rand = mulberry32(this.seed);
    this.cards = buildCards(opts.decks);
    shuffleInPlace(this.cards, this.rand);
  }

  get generation(): number {
    return this.gen;
  }

  /** True if the current round needed an emergency reshuffle (rules-spec §5). Reset by markRoundStart/shuffle. */
  get midRoundReshuffle(): boolean {
    return this.midRound;
  }

  remaining(): number {
    return this.cards.length - this.pos;
  }

  /** Cards dealt since the last full shuffle (for the cut card). */
  dealt(): number {
    return this.totalCards - this.remaining();
  }

  markRoundStart(): void {
    this.roundStart = this.pos;
    this.midRound = false;
  }

  drawSync(count: number): Card[] {
    if (count > this.remaining()) this.emergencyReshuffle(count);
    const out = this.cards.slice(this.pos, this.pos + count);
    this.pos += count;
    return out;
  }

  shuffleSync(): void {
    this.cards = buildCards(this.decks);
    shuffleInPlace(this.cards, this.rand);
    this.pos = 0;
    this.roundStart = 0;
    this.gen++;
    this.midRound = false;
  }

  draw(count: number): Promise<Card[]> {
    return Promise.resolve(this.drawSync(count));
  }

  shuffle(): Promise<void> {
    this.shuffleSync();
    return Promise.resolve();
  }

  /**
   * Shoe ran out mid-round: the discard tray (rounds already finished) plus any undealt cards
   * become a fresh shuffled shoe; cards on the table stay out of it. If that is still not
   * enough (no round start marked), fall back to a full reshuffle.
   */
  private emergencyReshuffle(needed: number): void {
    const table = this.cards.slice(this.roundStart, this.pos);
    const rest = [...this.cards.slice(0, this.roundStart), ...this.cards.slice(this.pos)];
    if (rest.length < needed) {
      this.shuffleSync();
    } else {
      shuffleInPlace(rest, this.rand);
      this.cards = [...table, ...rest];
      this.pos = table.length;
      this.roundStart = 0;
      this.gen++;
    }
    this.midRound = true;
  }
}
