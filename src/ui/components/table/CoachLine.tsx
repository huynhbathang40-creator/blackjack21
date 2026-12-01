import { Check, Info, Lightbulb } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { Coach } from "../../game/coach";

/** Hint caption + neutral coach feedback (MI-05): never red, never "wrong". */
export function CoachLine({ hint, coach }: { readonly hint: string | null; readonly coach: Coach | null }) {
  return (
    <div className="flex min-h-5 flex-col items-center gap-1 text-center text-footnote" data-testid="coach">
      <AnimatePresence initial={false} mode="popLayout">
        {coach && (
          <motion.p
            key={coach.text}
            className="inline-flex items-start gap-1.5 text-[var(--text-primary)]"
            data-kind={coach.kind}
            data-testid="coach-feedback"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {coach.kind === "match" ? (
              <Check size={16} className="mt-px shrink-0 text-win-fg" aria-hidden="true" />
            ) : (
              <Info size={16} className="mt-px shrink-0 text-brand-fg" aria-hidden="true" />
            )}
            <span>{coach.text}</span>
          </motion.p>
        )}
      </AnimatePresence>
      {hint && (
        <p className="inline-flex items-center gap-1.5 font-semibold text-brand-fg" data-testid="hint">
          <Lightbulb size={14} aria-hidden="true" />
          {hint}
        </p>
      )}
    </div>
  );
}
