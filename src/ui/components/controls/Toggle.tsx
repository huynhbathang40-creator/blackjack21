// In-house switch: <button role="switch">, 32x20 track inside a 44px hit area.
import { motion } from "motion/react";
import { cn } from "../../../lib/utils";
import { spring } from "../../motion/presets";

export function Toggle({
  label,
  checked,
  onChange,
  className,
  glass = true,
}: {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (next: boolean) => void;
  readonly className?: string;
  readonly glass?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-footnote font-semibold",
        glass && "glass glass-thin",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-block h-5 w-8 rounded-full border transition-colors duration-quick",
          checked ? "border-transparent bg-brand" : "border-glass-border-strong bg-tint-pressed",
        )}
      >
        <motion.span
          className="absolute top-[1px] left-[1px] block size-4 rounded-full bg-white shadow"
          animate={{ x: checked ? 12 : 0 }}
          transition={spring.snappy}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}
