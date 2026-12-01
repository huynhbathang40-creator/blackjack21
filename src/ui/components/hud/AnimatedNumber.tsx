// In-house AnimatedNumber (CountUp-style): tweens a motion value; reduced/instant = set at once.
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect } from "react";
import { ease } from "../../motion/presets";

export function AnimatedNumber({
  value,
  format,
  duration,
  className,
}: {
  readonly value: number;
  readonly format: (n: number) => string;
  /** Seconds; 0 = jump. */
  readonly duration: number;
  readonly className?: string;
}) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (duration <= 0) {
      mv.jump(value);
      return;
    }
    const c = animate(mv, value, { duration, ease: [...ease.standard] });
    return () => c.stop();
  }, [value, duration, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}
