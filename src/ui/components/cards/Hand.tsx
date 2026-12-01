// In-house Hand: overlapped cards, total pill, outcome badge slot above, active ring, split label.
import { AnimatePresence, motion } from "motion/react";
import { handValue, type Card, type Hand as EngineHand, type HandResult } from "../../../engine";
import { cn } from "../../../lib/utils";
import { totalPill } from "../../game/cardText";
import { spring, TIMING, type MotionPrefs } from "../../motion/presets";
import { OutcomeBadge } from "../feedback/OutcomeBadge";
import { Sparkles } from "../feedback/Sparkles";
import { PlayingCard } from "./PlayingCard";

export function TotalPill({ cards, label }: { readonly cards: readonly Card[]; readonly label: string }) {
  if (cards.length === 0) return <span className="h-7" aria-hidden="true" />;
  const v = handValue(cards);
  const bust = v.total > 21;
  return (
    <span
      className={cn("num inline-flex h-7 items-center rounded-full px-3 text-subhead font-semibold", bust ? "pill pill-loss" : "glass glass-thin")}
      data-testid={`${label}-total`}
      aria-label={`${label === "dealer" ? "Dealer" : "Hand"} total ${v.soft && v.total < 21 ? `soft ${v.total}` : v.total}${bust ? ", bust" : ""}`}
    >
      {bust ? `Bust ${v.total}` : totalPill(cards)}
    </span>
  );
}

export function PlayerHand({
  hand,
  index,
  count,
  active,
  result,
  prefs,
  images,
  celebrate,
  slowSlot,
  compact,
  initialDeal,
}: {
  readonly hand: EngineHand;
  readonly index: number;
  readonly count: number;
  readonly active: boolean;
  readonly result: HandResult | undefined;
  readonly prefs: MotionPrefs;
  readonly images: boolean;
  readonly celebrate: boolean;
  readonly slowSlot: boolean;
  readonly compact: boolean;
  readonly initialDeal: boolean;
}) {
  const done = !active && hand.status !== "playing";
  const badgeDelay = prefs.instant ? 0 : ((index * TIMING.badgeStagger + TIMING.dealTravel) * (prefs.reduced ? 0 : prefs.k)) / 1000;
  return (
    <motion.div
      layout={!prefs.instant && !prefs.reduced}
      transition={spring.soft}
      className="hand-wrap relative flex flex-col items-center gap-2"
      data-active={active && count > 1 ? "true" : undefined}
      data-done={done && count > 1 ? "true" : undefined}
      data-surrendered={hand.status === "surrendered" ? "true" : undefined}
      data-testid="player-hand"
      aria-label={count > 1 ? `Hand ${index + 1} of ${count}${active ? ", active" : ""}` : "Your hand"}
      role="group"
    >
      {count > 1 && (
        <span className={cn("on-felt text-footnote font-semibold", active ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]")}>
          Hand {index + 1} of {count}
          {hand.doubled ? " · doubled" : ""}
        </span>
      )}
      <div className="flex h-7 items-center">
        <AnimatePresence>
          {result && <OutcomeBadge key="badge" outcome={result.outcome} net={result.net} delay={badgeDelay} prefs={prefs} />}
        </AnimatePresence>
      </div>
      <div className="hand flex" data-compact={compact ? "true" : undefined}>
        {hand.cards.map((c, i) => (
          <PlayingCard
            key={i}
            card={c}
            prefs={prefs}
            images={images}
            dealOrder={initialDeal && !hand.fromSplit && i < 2 ? (i === 0 ? 0 : 2) : null}
          />
        ))}
        {slowSlot && <span className="card-slot skeleton-pulse" aria-hidden="true" />}
      </div>
      <TotalPill cards={hand.cards} label="player" />
      {celebrate && <Sparkles durationS={prefs.k * TIMING.celebration / 1000} />}
    </motion.div>
  );
}

export function DealerHand({
  cards,
  holeRevealed,
  prefs,
  images,
  slowSlot,
  initialDeal,
}: {
  readonly cards: readonly Card[];
  readonly holeRevealed: boolean;
  readonly prefs: MotionPrefs;
  readonly images: boolean;
  readonly slowSlot: boolean;
  readonly initialDeal: boolean;
}) {
  const visible = holeRevealed ? cards : cards.slice(0, 1);
  return (
    <div className="flex flex-col items-center gap-2" data-testid="dealer-hand" role="group" aria-label="Dealer">
      <span className="label-caps on-felt">Dealer</span>
      <div className="hand flex min-h-[calc(var(--card-w)*314/226)]">
        {cards.map((c, i) => (
          <PlayingCard
            key={i}
            card={c}
            faceDown={i === 1 && !holeRevealed}
            prefs={prefs}
            images={images}
            dealOrder={initialDeal && i < 2 ? (i === 0 ? 1 : 3) : null}
          />
        ))}
        {cards.length === 0 && <span className="card-slot opacity-40" aria-hidden="true" />}
        {slowSlot && <span className="card-slot skeleton-pulse" aria-hidden="true" />}
      </div>
      <TotalPill cards={visible} label="dealer" />
    </div>
  );
}
