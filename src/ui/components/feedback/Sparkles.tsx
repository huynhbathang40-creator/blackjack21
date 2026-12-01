// Blackjack celebration (MI-08): soft glow + ≤ 12 sparkle particles, ≤ 1000 ms, clipped to the hand.
import { motion } from "motion/react";

const N = 12;

export function Sparkles({ durationS }: { readonly durationS: number }) {
  return (
    <span className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
      <motion.span
        className="absolute inset-0 rounded-[var(--r-md)]"
        style={{ boxShadow: "0 0 32px 8px color-mix(in srgb, var(--bj-solid) 45%, transparent)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{ duration: durationS, ease: "easeOut" }}
      />
      {Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2;
        const r = 70 + (i % 3) * 14;
        return (
          <motion.span
            key={i}
            className="absolute top-1/2 left-1/2 block size-1.5 rounded-full"
            style={{ backgroundColor: "var(--bj-solid)" }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 0.6 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7, opacity: [0, 1, 0], scale: 1 }}
            transition={{ duration: durationS * 0.8, ease: "easeOut" }}
          />
        );
      })}
    </span>
  );
}
