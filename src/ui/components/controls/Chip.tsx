// In-house Chip (CSS .chip from tokens.css). aria-disabled keeps it focusable with a reason.
import { useId } from "react";

export function Chip({
  value,
  reason,
  onAdd,
  onDisabledPress,
  shortcut,
}: {
  readonly value: number;
  readonly reason: string | null;
  readonly onAdd: () => void;
  readonly onDisabledPress: (reason: string) => void;
  readonly shortcut?: string;
}) {
  const id = useId();
  return (
    <span className="has-tip relative inline-flex">
      <button
        type="button"
        className="chip"
        data-value={value}
        aria-label={`Add ${value} ${value === 1 ? "unit" : "units"}${shortcut ? `, ${shortcut}` : ""}`}
        aria-disabled={reason ? true : undefined}
        aria-describedby={reason ? id : undefined}
        aria-keyshortcuts={shortcut}
        onClick={() => (reason ? onDisabledPress(reason) : onAdd())}
      >
        <span aria-hidden="true">{value}</span>
      </button>
      {reason && (
        <>
          <span id={id} className="sr-only">
            {reason}
          </span>
          <span className="reason-tip" aria-hidden="true">
            {reason}
          </span>
        </>
      )}
    </span>
  );
}
