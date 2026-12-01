// In-house GlassButton (component-inventory.md): .btn + aria-disabled with a reason, key cap, hint marker.
import { forwardRef, useId, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "../../../lib/utils";

export interface GlassButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  readonly variant?: "primary" | "secondary";
  /** Why the action is unavailable; null/undefined = enabled. The button stays focusable (MI-04). */
  readonly reason?: string | null;
  /** Shortcut key shown as a key cap and included in the accessible name ("Double, D"). */
  readonly shortcut?: string;
  readonly recommended?: boolean;
  readonly pressed?: boolean;
  readonly onPress?: () => void;
  /** Called when the user presses the button while it is disabled (shows the reason). */
  readonly onDisabledPress?: (reason: string) => void;
  readonly children: ReactNode;
  readonly wrapperClassName?: string;
}

export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(function GlassButton(
  { variant = "secondary", reason, shortcut, recommended, pressed, onPress, onDisabledPress, children, className, wrapperClassName, ...rest },
  ref,
) {
  const id = useId();
  const disabled = Boolean(reason);
  return (
    <span className={cn("has-tip relative inline-flex", wrapperClassName)}>
      <button
        ref={ref}
        type="button"
        className={cn("btn w-full", variant === "primary" ? "btn-primary" : "btn-secondary", className)}
        aria-disabled={disabled || undefined}
        aria-describedby={disabled ? `${id}-reason` : undefined}
        aria-keyshortcuts={shortcut}
        data-recommended={recommended ? "true" : undefined}
        data-pressed={pressed ? "true" : undefined}
        onClick={() => {
          if (disabled) onDisabledPress?.(reason!);
          else onPress?.();
        }}
        {...rest}
      >
        {children}
        {shortcut && (
          <>
            <span className="keycap hidden lg:inline-grid" aria-hidden="true">
              {shortcut}
            </span>
            <span className="sr-only">, {shortcut}</span>
          </>
        )}
        {recommended && <span className="sr-only">, recommended</span>}
      </button>
      {disabled && (
        <>
          <span id={`${id}-reason`} className="sr-only">
            {reason}
          </span>
          <span className="reason-tip" aria-hidden="true">
            {reason}
          </span>
        </>
      )}
    </span>
  );
});
