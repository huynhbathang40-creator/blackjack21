// Settings / help sheet. Radix Dialog (radix-ui, approved in ADR 0002) restyled to glass-thick:
// bottom sheet on mobile, right sheet on desktop, or a centred dialog. Focus trap, Esc, focus return.
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "../../../lib/utils";

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  variant = "side",
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly description?: string;
  readonly children: ReactNode;
  readonly variant?: "side" | "center";
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          className={cn(
            "sheet-content glass glass-thick fixed z-50 flex flex-col outline-none",
            variant === "side"
              ? "inset-x-0 bottom-0 max-h-[85dvh] rounded-b-none pb-[env(safe-area-inset-bottom)] lg:inset-y-2 lg:right-2 lg:left-auto lg:max-h-none lg:w-[400px] lg:rounded-b-[var(--r-lg)]"
              : "top-1/2 left-1/2 max-h-[85dvh] w-[min(560px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2",
          )}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          {variant === "side" && (
            <span className="mx-auto mt-2 block h-[5px] w-9 rounded-full bg-glass-border-strong lg:hidden" aria-hidden="true" />
          )}
          <header className="flex items-center justify-between gap-3 px-5 pt-3 pb-2 lg:pt-5">
            <Dialog.Title className="text-title3 font-semibold">{title}</Dialog.Title>
            <Dialog.Close className="btn btn-secondary !p-0" aria-label="Close">
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </header>
          {description && <Dialog.Description className="sr-only">{description}</Dialog.Description>}
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
