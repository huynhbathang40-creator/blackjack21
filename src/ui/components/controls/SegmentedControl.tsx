// In-house segmented control: radiogroup with a sliding thumb (shared layoutId).
import { motion } from "motion/react";
import { useId, useRef, type KeyboardEvent } from "react";
import { cn } from "../../../lib/utils";
import { spring } from "../../motion/presets";

export interface SegmentOption<T extends string | number> {
  readonly value: T;
  readonly label: string;
}

export function SegmentedControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className,
  disabled,
}: {
  readonly label: string;
  readonly options: readonly SegmentOption<T>[];
  readonly value: T;
  readonly onChange: (v: T) => void;
  readonly className?: string;
  readonly disabled?: boolean;
}) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = options.findIndex((o) => o.value === value);

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (idx + delta + options.length) % options.length;
    onChange(options[next]!.value);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      onKeyDown={onKey}
      className={cn("surface-inset relative flex min-h-11 rounded-full p-1", disabled && "opacity-60", className)}
    >
      {options.map((o, i) => {
        const selected = o.value === value;
        return (
          <button
            key={String(o.value)}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative flex-1 rounded-full px-3 text-subhead font-semibold whitespace-nowrap",
              selected ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]",
            )}
          >
            {selected && (
              <motion.span
                layoutId={`${id}-thumb`}
                className="absolute inset-0 rounded-full bg-tint-pressed shadow-panel-sm"
                transition={spring.snappy}
                aria-hidden="true"
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
