import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { formatNumber, formatSigned } from "../../../lib/format";
import { cn } from "../../../lib/utils";
import type { SessionStats } from "../../game/bankrollModel";
import { TIMING, type MotionPrefs } from "../../motion/presets";
import { AnimatedNumber } from "./AnimatedNumber";

export function BankrollPanel({
  bankroll,
  delta,
  deltaKey,
  stats,
  prefs,
  className,
}: {
  readonly bankroll: number;
  /** Net of the round that just ended (shown for 1.5 s), or null. */
  readonly delta: number | null;
  readonly deltaKey: number;
  readonly stats: SessionStats;
  readonly prefs: MotionPrefs;
  readonly className?: string;
}) {
  // The delta shows for 1.5 s after each round (MI-07); hiddenKey records rounds whose delta has expired.
  const [hiddenKey, setHiddenKey] = useState<number | null>(null);
  useEffect(() => {
    if (delta === null) return;
    const t = setTimeout(() => setHiddenKey(deltaKey), TIMING.deltaShow);
    return () => clearTimeout(t);
  }, [delta, deltaKey]);
  const showDelta = delta !== null && hiddenKey !== deltaKey ? delta : null;

  const tick = prefs.instant || prefs.reduced ? 0 : (TIMING.bankrollTick * prefs.k) / 1000;
  return (
    <section className={cn("glass glass-regular self-start px-4 py-3 lg:p-5", className)} aria-label="Bankroll">
      <h2 className="label-caps">Bankroll</h2>
      <p className="flex items-baseline gap-1.5">
        <AnimatedNumber
          value={bankroll}
          duration={tick}
          format={(n) => formatNumber(Math.round(n * 2) / 2)}
          className="num text-title1 font-bold tracking-tight"
        />
        <span className="text-subhead text-[var(--text-secondary)]">units</span>
        <AnimatePresence>
          {showDelta !== null && showDelta !== 0 && (
            <motion.span
              key={deltaKey}
              className={cn("num text-subhead font-semibold", showDelta > 0 ? "text-win-fg" : "text-loss-fg")}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-hidden="true"
            >
              {formatSigned(showDelta)}
            </motion.span>
          )}
        </AnimatePresence>
      </p>
      {stats.decisions > 0 && (
        <p className="mt-1 text-footnote text-[var(--text-secondary)]" data-testid="accuracy">
          {stats.matched} of {stats.decisions} matched basic strategy
        </p>
      )}
    </section>
  );
}
