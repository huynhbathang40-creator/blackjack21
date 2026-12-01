import { WifiOff } from "lucide-react";
import { cutCardPosition } from "../../../engine";
import { cn } from "../../../lib/utils";
import type { ShoeInfo } from "../../game/ShoeManager";

export function ShoeIndicator({
  shoe,
  decksLeft,
  penetration,
  reshuffling,
  newShoe,
  cutCard,
  glass,
  className,
}: {
  readonly shoe: ShoeInfo;
  readonly decksLeft: number;
  readonly penetration: number;
  readonly reshuffling: boolean;
  readonly newShoe: boolean;
  readonly cutCard: boolean;
  readonly glass: boolean;
  readonly className?: string;
}) {
  const dealt = (shoe.totalCards - shoe.remaining) / shoe.totalCards;
  const cutAt = cutCardPosition(shoe.totalCards, penetration) / shoe.totalCards;
  const label = reshuffling ? "Shuffling…" : newShoe ? "New shoe" : `${decksLeft} ${decksLeft === 1 ? "deck" : "decks"}`;
  return (
    <div className={cn("flex flex-wrap items-center justify-end gap-2 lg:justify-start", className)}>
      <div
        className={cn("inline-flex min-h-9 items-center gap-2 rounded-full px-3", glass && "glass glass-thin")}
        role="img"
        aria-label={`Shoe: ${decksLeft} decks left, cut card at ${Math.round(penetration * 100)}%${cutCard ? ", cut card reached" : ""}`}
        data-testid="shoe"
      >
        <span className={cn("card-back-fallback block h-[17px] w-3 rounded-[2px] border-[1px]", reshuffling && "skeleton-pulse")} aria-hidden="true" />
        <span className="num text-footnote font-semibold" aria-hidden="true">
          {label}
        </span>
        <span className="track relative hidden w-12 sm:block lg:w-full lg:min-w-16 lg:flex-1" aria-hidden="true">
          <span className="fill" style={{ transform: `scaleX(${dealt})` }} />
          <span className="absolute top-0 bottom-0 w-[2px] bg-push" style={{ left: `${cutAt * 100}%` }} />
        </span>
        {cutCard && !reshuffling && (
          <span className="pill pill-push !min-h-5 !px-2 text-caption" aria-hidden="true">
            Cut card
          </span>
        )}
      </div>
      {shoe.local && !shoe.explicitLocal && (
        <span className="glass glass-thin inline-flex min-h-7 items-center gap-1 rounded-full px-2.5 text-footnote font-semibold" data-testid="local-shoe-chip">
          <WifiOff size={14} aria-hidden="true" /> Local shoe
        </span>
      )}
      {shoe.explicitLocal && (
        <span className="glass glass-thin hidden min-h-7 items-center rounded-full px-2.5 text-footnote font-semibold sm:inline-flex" data-testid="local-shoe-chip">
          Local shoe
        </span>
      )}
    </div>
  );
}
