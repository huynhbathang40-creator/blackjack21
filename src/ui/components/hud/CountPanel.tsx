import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { signed } from "../../game/countBook";
import type { MotionPrefs } from "../../motion/presets";

function Pulse({ value, prefs, children }: { readonly value: number; readonly prefs: MotionPrefs; readonly children: ReactNode }) {
  const prev = useRef(value);
  const [dir, setDir] = useState<{ d: "up" | "down"; key: number } | null>(null);
  useEffect(() => {
    if (value === prev.current) return;
    const d = value > prev.current ? "up" : "down";
    prev.current = value;
    // Several cards within 200 ms combine into one pulse.
    const t1 = setTimeout(() => setDir({ d, key: performance.now() }), 0);
    const t2 = setTimeout(() => setDir(null), 600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [value]);
  const scale = prefs.instant || prefs.reduced ? 1 : [1, 1.1, 1];
  return (
    <span className="inline-flex items-baseline gap-1">
      <motion.span key={dir?.key ?? 0} animate={{ scale }} transition={{ duration: 0.2 * (prefs.k || 1) }} className="inline-block">
        {children}
      </motion.span>
      <span className="w-3 text-footnote text-[var(--text-secondary)]" aria-hidden="true">
        {dir && !prefs.instant ? (dir.d === "up" ? "▲" : "▼") : ""}
      </span>
    </span>
  );
}

export function CountPanel({
  runningCount,
  trueCount,
  decksLeft,
  prefs,
  showCoach,
  onCloseCoach,
  shoeSlot,
  className,
}: {
  readonly runningCount: number;
  readonly trueCount: number;
  readonly decksLeft: number;
  readonly prefs: MotionPrefs;
  readonly showCoach: boolean;
  readonly onCloseCoach: () => void;
  readonly shoeSlot?: ReactNode;
  readonly className?: string;
}) {
  const hot = trueCount >= 2;
  const cold = trueCount <= -2;
  return (
    <section
      className={cn("glass glass-regular relative self-start px-4 py-3 transition-shadow duration-base lg:p-5", className)}
      style={hot ? { boxShadow: "inset 0 0 0 2px var(--count-hot), var(--shadow-glass)" } : undefined}
      aria-label="Hi-Lo count"
      data-testid="count-panel"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="label-caps">Hi-Lo</h2>
        {hot && <span className="pill pill-hot !min-h-5 !px-2 text-caption">Favourable</span>}
        {cold && <span className="pill pill-cold !min-h-5 !px-2 text-caption">Unfavourable</span>}
      </div>
      <dl className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0">
        <div className="flex items-baseline gap-1">
          <dt className="text-footnote text-[var(--text-secondary)]">RC</dt>
          <dd className="num text-title2 font-semibold" data-testid="running-count">
            <Pulse value={runningCount} prefs={prefs}>
              {signed(runningCount)}
            </Pulse>
          </dd>
        </div>
        <div className="flex items-baseline gap-1">
          <dt className="text-subhead text-[var(--text-secondary)]">TC</dt>
          <dd className="num text-subhead font-semibold" data-testid="true-count">
            {signed(trueCount)}
          </dd>
        </div>
        <div className="flex items-baseline gap-1">
          <dt className="sr-only">Decks left</dt>
          <dd className="num text-subhead text-[var(--text-secondary)]">
            {decksLeft} {decksLeft === 1 ? "deck" : "decks"}
          </dd>
        </div>
      </dl>
      {shoeSlot}
      <AnimatePresence>
        {showCoach && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="surface-inset mt-2 flex items-start gap-2 p-2 text-footnote"
            role="note"
          >
            <span className="flex-1">Hi-Lo: 2–6 = +1, 7–9 = 0, 10–A = −1. True count = running count ÷ decks left (rounded down).</span>
            <button type="button" className="btn btn-secondary !min-h-8 !min-w-8 !p-0" onClick={onCloseCoach} aria-label="Close count tip">
              <X size={16} aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
