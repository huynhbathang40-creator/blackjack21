// Offline toast (MI-13): bottom-centre, info tone, no focus steal, 6 s auto-dismiss paused on hover/focus.
import { Info, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { TIMING, type MotionPrefs } from "../../motion/presets";

export function Toast({ message, onClose, prefs }: { readonly message: string | null; readonly onClose: () => void; readonly prefs: MotionPrefs }) {
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (!message || hold) return;
    const t = setTimeout(onClose, TIMING.toast);
    return () => clearTimeout(t);
  }, [message, hold, onClose]);
  const move = !prefs.instant && !prefs.reduced;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 pb-[env(safe-area-inset-bottom)]">
      <AnimatePresence>
        {message && (
          <motion.div
            className="glass glass-thick pointer-events-auto flex max-w-md items-start gap-3 p-3 pl-4"
            data-testid="toast"
            initial={{ opacity: 0, y: move ? 8 : 0 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: prefs.instant ? 0 : 0.15 } }}
            transition={{ duration: prefs.instant ? 0 : 0.2 }}
            onMouseEnter={() => setHold(true)}
            onMouseLeave={() => setHold(false)}
            onFocus={() => setHold(true)}
            onBlur={() => setHold(false)}
          >
            <Info size={20} className="mt-0.5 shrink-0 text-brand-fg" aria-hidden="true" />
            <p className="flex-1 text-subhead">{message}</p>
            <button type="button" className="btn btn-secondary !p-0" onClick={onClose} aria-label="Close message">
              <X size={18} aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
