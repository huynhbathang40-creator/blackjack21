import { useState } from "react";
import { GlassButton } from "./GlassButton";

/** Button with an inline confirm step ("Reset bankroll to 1,000 units?" Confirm / Cancel). */
export function ConfirmButton({
  label,
  question,
  onConfirm,
  reason,
  testId,
}: {
  readonly label: string;
  readonly question: string;
  readonly onConfirm: () => void;
  readonly reason?: string | null;
  readonly testId?: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <GlassButton onPress={() => setAsking(true)} reason={reason ?? null} className="w-full justify-start" wrapperClassName="w-full" data-testid={testId}>
        {label}
      </GlassButton>
    );
  }
  return (
    <div className="surface-inset flex flex-col gap-2 p-3" role="group" aria-label={question}>
      <p className="text-subhead font-semibold">{question}</p>
      <div className="grid grid-cols-2 gap-2">
        <GlassButton
          variant="primary"
          autoFocus
          onPress={() => {
            onConfirm();
            setAsking(false);
          }}
          data-testid={testId ? `${testId}-confirm` : undefined}
        >
          Confirm
        </GlassButton>
        <GlassButton onPress={() => setAsking(false)}>Cancel</GlassButton>
      </div>
    </div>
  );
}
