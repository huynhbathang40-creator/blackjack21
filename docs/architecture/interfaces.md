# Interfaces (first draft)

Owner: Atlas · Status: Accepted for first draft · Date: 2026-12-01

These are the shared contracts. Kit implements them as written (file names in
[overview.md](overview.md) section 2). Changing any of them needs an ADR. Money is
always **units** (abstract chips; no real money). All types are `readonly`-friendly;
the reducer never mutates its input.

## 1. Cards and ranks (`engine/cards.ts`)

```ts
export type CardValue =
  | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10"
  | "JACK" | "QUEEN" | "KING" | "ACE";
export type Suit = "SPADES" | "DIAMONDS" | "CLUBS" | "HEARTS";

/** Same shape as the Deck of Cards API card (extra API fields are dropped). */
export interface Card {
  readonly code: string;   // "0H" = ten of hearts, "AS", "KD"; an ID only, never parsed for rank
  readonly value: CardValue;
  readonly suit: Suit;
  readonly image?: string; // API image URL; absent is fine, UI must not depend on it
}

/** Blackjack rank: ten-value cards collapse to "10". Used by strategy, counting, pairs. */
export type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10";
export const RANKS: readonly Rank[]; // ["2",...,"10","A"] — same order as strategy upcards

export function rankOf(card: Card): Rank;        // "JACK"|"QUEEN"|"KING"|"10" -> "10", "ACE" -> "A"
export function cardPoints(rank: Rank): number;  // A -> 11, "10" -> 10, else Number(rank)
export function isTenValue(card: Card): boolean;
export function isAce(card: Card): boolean;
```

## 2. Hand values (`engine/hand.ts`)

```ts
export interface HandValue {
  readonly total: number;  // best total <= 21 if possible, else the hard (busted) total
  readonly soft: boolean;  // an ace is still counted as 11
}
export function handValue(cards: readonly Card[]): HandValue;
export function isBusted(cards: readonly Card[]): boolean;
/** Two cards, A + ten-value, and NOT from a split. */
export function isBlackjack(cards: readonly Card[], fromSplit: boolean): boolean;
/** Two cards of the same Rank (ten-values pair with each other: K,Q is "10,10"). */
export function isPair(cards: readonly Card[]): boolean;
```

## 3. Rules (`engine/rules.ts`)

```ts
export interface RulesConfig {
  readonly decks: number;                 // 1..8 in the UI (API allows 1..20)
  readonly dealerHitsSoft17: boolean;     // false = S17
  readonly blackjackPayout: number;       // 1.5 (3:2) or 1.2 (6:5)
  readonly doubleAllowed: "any2" | "9-11" | "10-11";
  readonly doubleAfterSplit: boolean;
  readonly maxHands: number;              // 1 = no splitting, default 4
  readonly resplitAces: boolean;
  readonly hitSplitAces: boolean;
  readonly surrender: "none" | "late";
  readonly insurance: boolean;            // offer insurance on dealer Ace
  readonly dealerPeek: boolean;
  readonly penetration: number;           // 0.5..0.95, fraction dealt before reshuffle
}

export const DEFAULT_RULES: RulesConfig = {
  decks: 6, dealerHitsSoft17: false, blackjackPayout: 1.5, doubleAllowed: "any2",
  doubleAfterSplit: true, maxHands: 4, resplitAces: false, hitSplitAces: false,
  surrender: "late", insurance: true, dealerPeek: true, penetration: 0.75,
};

/** Clamps ranges; if !dealerPeek forces surrender "none" (no early surrender in v1). */
export function normalizeRules(input: Partial<RulesConfig>): RulesConfig;
export function needsReshuffle(remaining: number, totalCards: number, penetration: number): boolean;
// (needsReshuffle lives in engine/cutCard.ts) = (totalCards - remaining) / totalCards >= penetration
```

No-peek (`dealerPeek: false`) in v1: dealer blackjack is checked at the end and beats
every non-blackjack hand for its full (doubled/split) bet.

## 4. Hands, phases and round state (`engine/types.ts`)

```ts
export type HandStatus = "playing" | "stood" | "busted" | "doubled" | "surrendered" | "blackjack";

export interface Hand {
  readonly id: number;            // stable within a round, for React keys / layout animation
  readonly cards: readonly Card[];
  readonly bet: number;           // already doubled if doubled
  readonly status: HandStatus;
  readonly fromSplit: boolean;
  readonly doubled: boolean;      // true even if the doubled hand then busted
  readonly splitAces: boolean;
}

export type Phase =
  | "betting"     // bet chosen; rules may change (SET_RULES)
  | "dealing"     // waiting for the initial 4 cards (pendingDraw count 4)
  | "insurance"   // up-card Ace and rules.insurance; peek happens after the decision
  | "playerTurn"  // player.activeHandIndex is the hand being played
  | "dealerTurn"  // hole card revealed; dealer draws via pendingDraw
  | "roundOver";  // result settled; NEXT_ROUND -> betting

export type DrawTarget = "initial" | "player" | "split" | "dealer";
export interface PendingDraw { readonly count: number; readonly target: DrawTarget }

export interface DealerState {
  readonly cards: readonly Card[];  // [up, hole, ...draws]
  readonly holeRevealed: boolean;
  readonly peeked: boolean;         // dealer checked for blackjack this round (UI cue)
}

export interface InsuranceState {
  readonly offered: boolean;
  readonly taken: boolean;
  readonly bet: number;             // bet / 2 when taken, else 0
}

export interface RoundState {
  readonly phase: Phase;
  readonly rules: RulesConfig;            // locked from DEAL until NEXT_ROUND
  readonly bankroll: number | null;       // units not on the table; null = unlimited (simulation)
  readonly bet: number;                   // base bet for the current/next round
  readonly player: { readonly hands: readonly Hand[]; readonly activeHandIndex: number };
  readonly dealer: DealerState;
  readonly insurance: InsuranceState;
  readonly pendingDraw: PendingDraw | null;
  readonly result: RoundResult | null;    // non-null only in "roundOver"
  readonly roundNumber: number;           // increments on DEAL
  readonly lastError: { readonly event: GameEvent["type"]; readonly reason: string } | null;
}

export function initialRoundState(rules: RulesConfig, bankroll: number | null, bet: number): RoundState;
export function visibleCards(state: RoundState): readonly Card[]; // all face-up cards; hole card only if holeRevealed
```

## 5. Events, reducer, legal actions (`engine/reducer.ts`, `engine/legal.ts`)

```ts
export type PlayAction = "HIT" | "STAND" | "DOUBLE" | "SPLIT" | "SURRENDER";

export type GameEvent =
  | { readonly type: "SET_RULES"; readonly rules: RulesConfig }
  | { readonly type: "PLACE_BET"; readonly amount: number }
  | { readonly type: "DEAL" }
  | { readonly type: "CARDS_DRAWN"; readonly cards: readonly Card[] }
  | { readonly type: "TAKE_INSURANCE" }
  | { readonly type: "DECLINE_INSURANCE" }
  | { readonly type: "HIT" }
  | { readonly type: "STAND" }
  | { readonly type: "DOUBLE" }
  | { readonly type: "SPLIT" }
  | { readonly type: "SURRENDER" }
  | { readonly type: "NEXT_ROUND" }
  | { readonly type: "SET_BANKROLL"; readonly bankroll: number | null }; // betting/roundOver only (reset)

/** Events a user (or simulation policy) can choose. CARDS_DRAWN is internal. */
export type UserEventType = Exclude<GameEvent["type"], "CARDS_DRAWN">;

export function roundReducer(state: RoundState, event: GameEvent): RoundState;
/** Returns [] while pendingDraw !== null. The UI renders buttons only from this. */
export function legalActions(state: RoundState): readonly UserEventType[];
```

An event not in `legalActions(state)` (or a `CARDS_DRAWN` that does not match
`pendingDraw`) returns `{ ...state, lastError: { event, reason } }` and changes nothing
else. Any accepted event clears `lastError`.

### Transition table

| Phase | Event | Guard | Effect |
|---|---|---|---|
| betting | `SET_RULES` | — | replace `rules` |
| betting | `PLACE_BET` | `amount ≥ 1`, integer, `≤ bankroll` | `bet = amount` |
| betting | `DEAL` | `bet ≥ 1`, `bet ≤ bankroll` | `bankroll -= bet`; one hand `{bet}`; `roundNumber++`; → dealing, `pendingDraw {4,"initial"}` |
| dealing | `CARDS_DRAWN` (4) | — | order player, dealer up, player, dealer hole; then **after-deal check** |
| insurance | `TAKE_INSURANCE` | `bankroll ≥ bet/2` | `bankroll -= bet/2`; then **peek** |
| insurance | `DECLINE_INSURANCE` | — | then **peek** |
| playerTurn | `HIT` | active hand `playing`, not split-aces (unless `hitSplitAces`) | `pendingDraw {1,"player"}` |
| playerTurn | `STAND` | active hand `playing` | status `stood`; **advance** |
| playerTurn | `DOUBLE` | 2 cards; total allowed by `doubleAllowed`; if `fromSplit` needs DAS; not split aces; `bankroll ≥ hand.bet` | `bankroll -= hand.bet`; bet ×2; `doubled`; `pendingDraw {1,"player"}` |
| playerTurn | `SPLIT` | `isPair`; `hands.length < maxHands`; aces: not already split aces unless `resplitAces`; `bankroll ≥ hand.bet` | replace with two hands (one card each, same bet, `fromSplit`), `pendingDraw {2,"split"}` (one card to each, in order) |
| playerTurn | `SURRENDER` | `rules.surrender === "late"`, single unsplit hand, 2 cards | status `surrendered`; **advance** |
| playerTurn / dealing / dealerTurn | `CARDS_DRAWN` | matches `pendingDraw` | apply (below) |
| roundOver | `NEXT_ROUND` | — | → betting; hands cleared; `bet` kept (re-bet), `result = null` |
| betting / roundOver | `SET_BANKROLL` | — | replace bankroll |

Rules applied inside transitions:
- **After-deal check:** if up-card is Ace and `rules.insurance` → insurance. Else **peek**.
- **Peek:** if `dealerPeek` and up-card is A or ten-value: `peeked = true`; if dealer
  blackjack → reveal hole, **settle** (player blackjack pushes). Otherwise, if the player
  has blackjack → status `blackjack`, reveal hole, **settle**. Else → playerTurn.
  (Without peek: player blackjack still settles at once; dealer blackjack is found at settlement.)
- **Player card applied** (`"player"`): bust → `busted`; doubled → `doubled` (or `busted`);
  total 21 → `stood`; then **advance** if the hand is no longer `playing`.
- **Split cards applied** (`"split"`): one card to each new hand; split aces without
  `hitSplitAces` → both `stood`; any hand at 21 → `stood`; **advance** if needed.
- **Advance:** next hand with status `playing` becomes active; none left → dealerTurn.
- **dealerTurn entry:** reveal hole. If every hand is `busted`/`surrendered`/`blackjack`
  → **settle**. Else `pendingDraw {1,"dealer"}` while `dealerShouldHit(cards, rules)`,
  otherwise **settle**.
- **Settle:** `result = settleRound(state)`; `bankroll += Σ returned`; → roundOver.

### Settlement (`engine/settle.ts`)

```ts
export type HandOutcome = "blackjack" | "win" | "push" | "loss" | "bust" | "surrender";

export interface HandResult {
  readonly handId: number;
  readonly outcome: HandOutcome;
  readonly bet: number;       // final bet (after double)
  readonly net: number;       // +bet×blackjackPayout | +bet | 0 | -bet | -bet/2
}

export interface RoundResult {
  readonly hands: readonly HandResult[];
  readonly insurance: { readonly bet: number; readonly net: number } | null; // +2×bet or -bet
  readonly net: number;            // Σ hand nets + insurance net
  readonly initialBet: number;     // base bet placed at DEAL
  readonly totalWagered: number;   // Σ final hand bets + insurance bet
  readonly dealerTotal: number;
  readonly dealerBlackjack: boolean;
  readonly dealerBusted: boolean;
}
export function settleRound(state: RoundState): RoundResult;
export function dealerShouldHit(cards: readonly Card[], rules: RulesConfig): boolean; // < 17, or soft 17 with H17
```
Returned to bankroll per hand = `bet + net` (surrender returns `bet/2`); insurance returns
`3 × insBet` on dealer blackjack, else 0.

## 6. Shoe (`shoe/types.ts`)

```ts
export type ShoeSource = "api" | "local";

export interface Shoe {
  readonly decks: number;
  readonly totalCards: number;          // decks × 52
  readonly source: ShoeSource;          // FallbackShoe reports its current delegate
  readonly generation: number;          // +1 on every shuffle (incl. emergency / fallback swap)
  remaining(): number;
  /** Resolves with exactly `count` cards. Reshuffles first if fewer remain (generation++). */
  draw(count: number): Promise<Card[]>;
  /** Full reset: all cards back, shuffled. */
  shuffle(): Promise<void>;
}

export interface SyncShoe {
  readonly decks: number;
  readonly totalCards: number;
  readonly generation: number;
  remaining(): number;
  drawSync(count: number): Card[];
  shuffleSync(): void;
}

export class ShoeError extends Error {
  constructor(
    readonly kind: "network" | "timeout" | "api" | "notFound" | "invalidResponse",
    message: string,
    readonly cause?: unknown,
  );
}

// shoe/rng.ts
export function mulberry32(seed: number): () => number;
export function shuffleInPlace<T>(arr: T[], rand: () => number): void; // Fisher–Yates

// shoe/LocalShoe.ts — constructed shuffled; one PRNG for the whole session
export class LocalShoe implements Shoe, SyncShoe {
  constructor(opts: { decks: number; seed: number });
  readonly seed: number;
}

// shoe/ApiShoe.ts
export class ApiShoe implements Shoe {
  static create(opts: { decks: number; fetchImpl?: typeof fetch; storage?: Storage | null }): Promise<ApiShoe>;
}

// shoe/FallbackShoe.ts
export class FallbackShoe implements Shoe {
  constructor(opts: { primary: Promise<Shoe>; fallback: () => Shoe; onFallback: (reason: ShoeError) => void });
}

// shoe/createShoe.ts
export type ShoeMode = "api" | "local";
export function createShoe(opts: {
  decks: number; mode: ShoeMode; seed: number; onFallback: (reason: ShoeError) => void;
}): Shoe;
```
`LocalShoe` builds cards in API format (`code` uses `"0"` for ten, `value` `"10"`), with
`image: https://deckofcardsapi.com/static/img/<code>.png` except the ace of diamonds
(`aceDiamonds.png`). `fetchImpl`/`storage` injection exists for tests.

## 7. Strategy (`strategy/`)

```ts
export type ChartCode = "H" | "S" | "D" | "Ds" | "P" | "Ph" | "R" | "-";

/** Mirrors the basic-strategy JSON schema. Every row has 10 entries in `dealerUpcards` order. */
export interface StrategyTable {
  readonly name: string;
  readonly dealerUpcards: readonly Rank[];                                   // "2".."10","A"
  readonly hard: Readonly<Record<string, readonly ChartCode[]>>;            // "8".."17"
  readonly soft: Readonly<Record<string, readonly ChartCode[]>>;            // "A,2".."A,9"
  readonly pairs: Readonly<Record<string, readonly ChartCode[]>>;           // "A,A","10,10",.."2,2"
  readonly surrender: Readonly<Record<string, readonly ChartCode[]>>;       // "15","16" ("R" | "-")
}

/** Cell override; the expected shape of h17-adjustments.json entries. */
export interface ChartOverride {
  readonly table: "hard" | "soft" | "pairs" | "surrender";
  readonly row: string;      // "11", "A,8", "8,8"
  readonly upcard: Rank;
  readonly code: ChartCode;
}

export function loadStrategyTable(json: unknown): StrategyTable;               // validates, throws on bad data
export function loadOverrides(json: unknown): readonly ChartOverride[];        // adapter for Sully's file
export function applyOverrides(t: StrategyTable, o: readonly ChartOverride[]): StrategyTable;
export function strategyTableFor(rules: RulesConfig): StrategyTable;           // base S17 (+H17 overrides), memoised

export interface Deviation {
  readonly hand: string;         // "16", "10,10", "insurance"
  readonly upcard: Rank;
  readonly action: ChartCode | "INSURE"; // JSON "take insurance" -> "INSURE"; used only by decideInsurance
  readonly index: number;
  readonly direction: "atOrAbove" | "atOrBelow";
}
export function loadDeviations(json: unknown): readonly Deviation[];          // reads illustrious18 + fab4

export interface DecideOptions {
  readonly legal: readonly PlayAction[];        // from legalActions(state) ∩ PlayAction
  readonly trueCount?: number;                  // required when deviations are given
  readonly deviations?: readonly Deviation[];
  readonly table?: StrategyTable;               // default strategyTableFor(rules)
}

export interface Decision {
  readonly action: PlayAction;                  // always one of options.legal
  readonly code: ChartCode;                     // raw chart cell before resolution
  readonly source: "deviation" | "surrender" | "pairs" | "soft" | "hard";
  readonly deviation?: Deviation;
}

export function decide(hand: Hand, upcard: Card, rules: RulesConfig, options: DecideOptions): Decision;
export function decideInsurance(trueCount: number | null, deviations: readonly Deviation[] | null): boolean; // basic: never
```

`decide` algorithm: (1) deviation matching this hand (pair key for 2-card pairs, else hard
total for hard hands) whose index condition holds and whose action is legal; (2) surrender
table if `SURRENDER` legal and cell is `R`; (3) pairs if `SPLIT` legal (`Ph` → split only if
`rules.doubleAfterSplit`, else continue); (4) soft table (`"A,<total-11>"`; soft 12 → H,
soft ≥ 20 → S); (5) hard table (≤ 8 → H, ≥ 17 → S). Resolve `D` → DOUBLE else HIT,
`Ds` → DOUBLE else STAND, `P` not legal → fall through to totals. True counts are floored
before comparing to an index.

## 8. Counting (`counting/`)

```ts
export interface CountingSystem {
  readonly id: string;                         // "hi-lo"
  readonly name: string;
  readonly balanced: boolean;
  readonly tags: Readonly<Record<Rank, number>>;
  initialRunningCount(decks: number): number;  // 0 for balanced systems
}
export function loadCountingSystem(json: unknown): CountingSystem;  // adapter for counting/hi-lo.json
export const HI_LO: CountingSystem;

export type TrueCountRounding = "floor" | "exact" | "halfDeck";
export function tagOf(card: Card, system: CountingSystem): number;
export function runningCountOf(cards: readonly Card[], system: CountingSystem): number;
/** rc / (remainingCards / 52); "halfDeck" rounds decks remaining to 0.5 (min 0.5) then floors. */
export function trueCount(rc: number, remainingCards: number, rounding?: TrueCountRounding): number;

/** Mutable counter for the simulation hot loop. UI derives counts instead (overview §5). */
export interface Counter {
  readonly system: CountingSystem;
  readonly runningCount: number;
  observe(card: Card): void;
  observeAll(cards: readonly Card[]): void;
  reset(decks: number): void;                  // runningCount = initialRunningCount(decks)
  trueCount(remainingCards: number, rounding?: TrueCountRounding): number;
}
export function createCounter(system: CountingSystem, decks: number): Counter;

/** Bet ramp: units = units of the highest step with tc >= step.tc, else `base`. */
export interface BetRamp { readonly base: number; readonly steps: readonly { readonly tc: number; readonly units: number }[] }
export const DEFAULT_RAMP: BetRamp; // { base: 1, steps: [{tc:2,units:2},{tc:3,units:4},{tc:4,units:6},{tc:5,units:8}] }
export function betForTrueCount(ramp: BetRamp, tc: number): number;
```

## 9. Simulation (`sim/types.ts`)

```ts
export type PlayPolicyId = "basic" | "basic+deviations" | "mimicDealer" | "neverBust";

export interface SimConfig {
  readonly rules: RulesConfig;
  readonly rounds: number;                     // 1_000..10_000_000
  readonly seed: number;                       // uint32; same seed across arms = common random numbers
  readonly play: PlayPolicyId;                 // "basic+deviations" requires counting
  readonly counting: "hi-lo" | null;
  readonly betRamp: BetRamp | null;            // null = flat 1 unit; non-null requires counting
  readonly insurance: "never" | "index";       // "index" requires counting (Hi-Lo TC >= 3)
  readonly trueCountRounding: TrueCountRounding;
  readonly bankroll: number;                   // units, start of each bankroll path (RoR)
  readonly pathRounds: number;                 // rounds per bankroll path segment, e.g. 10_000
  readonly maxPaths: number;                   // e.g. 20
}

export interface SimArm { readonly id: string; readonly label: string; readonly config: SimConfig }

export interface SimProgress {
  readonly armIndex: number;                   // 0-based arm being run
  readonly armCount: number;
  readonly roundsDone: number;                 // in the current arm
  readonly roundsTotal: number;                // in the current arm
  readonly fraction: number;                   // 0..1 across all arms
  readonly elapsedMs: number;
  readonly roundsPerSecond: number;
  readonly etaMs: number | null;
  readonly partial: { readonly edge: number; readonly se: number }; // running estimate for the live readout
}

export interface Ci95 { readonly low: number; readonly high: number }

export interface TrueCountBucket {
  readonly tc: number;                         // floor(TC) at bet time, clamped to [-6, +8]
  readonly rounds: number;
  readonly frequency: number;                  // rounds / total rounds
  readonly evPerRound: number;                 // units
  readonly edge: number;                       // net / initial bet in bucket
  readonly se: number;
  readonly ci95: Ci95;
}

export interface SimulationResult {
  readonly armId: string;
  readonly label: string;
  readonly config: SimConfig;                  // includes seed: every result is reproducible
  readonly roundsPlayed: number;
  readonly handsPlayed: number;                // includes split hands
  readonly totalInitialBet: number;
  readonly totalWagered: number;
  readonly net: number;                        // units
  readonly evPerRound: number;                 // mean net per round, units
  readonly sdPerRound: number;                 // Welford SD of net per round
  readonly sePerRound: number;                 // sd / sqrt(rounds)
  readonly ci95PerRound: Ci95;                 // evPerRound ± 1.96·se
  readonly edge: number;                       // net / totalInitialBet (fraction; -0.005 = -0.5%)
  readonly edgeSe: number;                     // sePerRound / meanInitialBet (approximation, documented in UI)
  readonly edgeCi95: Ci95;
  readonly rates: {                            // fractions
    readonly win: number; readonly loss: number; readonly push: number;   // per hand
    readonly playerBlackjack: number; readonly dealerBlackjack: number;   // per round
    readonly bust: number; readonly surrender: number;                    // per hand
    readonly double: number; readonly split: number;                      // per round
    readonly insuranceTaken: number;                                      // per round
  };
  readonly byTrueCount: readonly TrueCountBucket[] | null;  // null when counting is null
  readonly bankrollPaths: {
    readonly startBankroll: number;
    readonly pointEvery: number;               // rounds between stored points (≤ 200 points/path)
    readonly paths: readonly (readonly number[])[]; // consecutive segments of pathRounds, bankroll values
    readonly mean: readonly number[];          // pointwise mean of paths
  };
  readonly riskOfRuin: {
    readonly method: "segments";               // fraction of path segments that hit ≤ 0
    readonly value: number;
    readonly bankroll: number;
    readonly horizonRounds: number;            // = pathRounds
    readonly paths: number;
  } | null;                                    // null when fewer than 2 full segments
  readonly durationMs: number;
  readonly roundsPerSecond: number;
}

export interface ArmComparison {                // computed by sim/stats.ts compareArms(a, b)
  readonly baselineArmId: string;
  readonly armId: string;
  readonly diffEdge: number;                   // b.edge - a.edge
  readonly se: number;                         // sqrt(seA² + seB²): conservative; CRN makes the true SE smaller
  readonly ci95: Ci95;
  readonly significant: boolean;               // CI excludes 0
}

// Worker messages
export type SimRequest =
  | { readonly type: "run"; readonly runId: string; readonly arms: readonly SimArm[] }
  | { readonly type: "cancel"; readonly runId: string };

export type SimResponse =
  | { readonly type: "progress"; readonly runId: string; readonly progress: SimProgress }
  | { readonly type: "result"; readonly runId: string; readonly results: readonly SimulationResult[] }
  | { readonly type: "cancelled"; readonly runId: string }
  | { readonly type: "error"; readonly runId: string; readonly message: string };

// sim/runner.ts — all logic, no worker APIs; unit-tested directly
export interface Run {
  step(maxRounds: number): boolean;            // true when finished
  progress(): Omit<SimProgress, "armIndex" | "armCount" | "fraction">;
  result(): SimulationResult;
}
export function validateSimConfig(c: SimConfig): string | null; // error message or null
export function createRun(arm: SimArm): Run;

// sim/autoplay.ts
export interface PolicyContext { readonly runningCount: number; readonly trueCount: number }
export interface Policy {
  bet(ctx: PolicyContext): number;
  insurance(state: RoundState, ctx: PolicyContext): boolean;
  act(state: RoundState, ctx: PolicyContext): PlayAction;  // must be legal
}
export function makePolicy(config: SimConfig): Policy;
/** Plays one round: from "betting" (bet already placed) to "roundOver". After every dispatch it feeds newly
 *  visible cards (diff of visibleCards) to the counter, so mid-round TC is correct and the
 *  hole card is counted only when revealed. */
export function playRoundSync(state: RoundState, shoe: SyncShoe, policy: Policy, counter: Counter | null): RoundState;
```

Simulation round loop (`createRun`): between rounds, if `needsReshuffle` → `shuffleSync()`
and `counter.reset`; compute TC; `PLACE_BET` from the policy; `playRoundSync`; record
`result` into Welford accumulators, TC buckets, rates and the current bankroll path; `NEXT_ROUND`.
Simulations use `bankroll: null` (unlimited) in `RoundState`; the bankroll path is
tracked by the runner, not the reducer.
