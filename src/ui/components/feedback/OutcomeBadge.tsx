// In-house OutcomeBadge: solid pill + icon + word + amount; meaning never colour-only (MI-07).
import { Check, Equal, Star, X } from "lucide-react";
import { motion } from "motion/react";
import type { HandOutcome } from "../../../engine";
import { formatSigned } from "../../../lib/format";
import { spring, type MotionPrefs } from "../../motion/presets";

const LOOK: Readonly<Record<HandOutcome, { word: string; cls: string; Icon: typeof Check }>> = {
  win: { word: "Win", cls: "pill-win", Icon: Check },
  blackjack: { word: "Blackjack", cls: "pill-bj", Icon: Star },
  push: { word: "Push", cls: "pill-push", Icon: Equal },
  loss: { word: "Lose", cls: "pill-loss", Icon: X },
  bust: { word: "Bust", cls: "pill-loss", Icon: X },
  surrender: { word: "Surrendered", cls: "pill-loss", Icon: X },
};

export function OutcomeBadge({
  outcome,
  net,
  delay,
  prefs,
}: {
  readonly outcome: HandOutcome;
  readonly net: number;
  readonly delay: number;
  readonly prefs: MotionPrefs;
}) {
  const { word, cls, Icon } = LOOK[outcome];
  return (
    <motion.span
      className={`pill ${cls} num`}
      data-testid="outcome"
      data-outcome={outcome}
      initial={prefs.instant ? false : prefs.reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={prefs.reduced ? { duration: 0.15, delay } : { ...spring.snappy, delay }}
    >
      <Icon size={14} strokeWidth={3} aria-hidden="true" />
      {word} {formatSigned(net)}
    </motion.span>
  );
}
