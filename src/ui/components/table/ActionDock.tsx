import type { RefObject } from "react";
import type { PlayAction } from "../../../engine";
import { cn } from "../../../lib/utils";
import { ACTION_LABEL } from "../../game/coach";
import type { Game } from "../../hooks/useRound";
import { GlassButton } from "../controls/GlassButton";

const KEYS: Readonly<Record<PlayAction, string>> = { HIT: "H", STAND: "S", DOUBLE: "D", SPLIT: "P", SURRENDER: "R" };

export function ActionDock({
  game,
  pressed,
  hitRef,
  surrenderShown,
}: {
  readonly game: Game;
  readonly pressed: string | null;
  readonly hitRef: RefObject<HTMLButtonElement | null>;
  readonly surrenderShown: boolean;
}) {
  const rec = game.hint?.action ?? null;
  const btn = (a: PlayAction, cls: string) => (
    <GlassButton
      key={a}
      ref={a === "HIT" ? hitRef : undefined}
      reason={game.reasonOf(a)}
      shortcut={KEYS[a]}
      recommended={rec === a}
      pressed={pressed === KEYS[a]}
      onPress={() => game.act(a)}
      onDisabledPress={game.flash}
      wrapperClassName={cls}
      className="h-full"
      data-testid={`action-${a.toLowerCase()}`}
    >
      {ACTION_LABEL[a]}
      {rec === a && (
        <span className="rounded-full bg-brand px-1.5 py-0.5 text-caption font-bold text-white" aria-hidden="true">
          Hint
        </span>
      )}
    </GlassButton>
  );
  const row2 = surrenderShown ? "grid-cols-3" : "grid-cols-2";
  return (
    <div className="flex flex-col gap-2 lg:flex-row" role="group" aria-label="Actions">
      <div className="grid h-[52px] grid-cols-2 gap-2 lg:contents">
        {btn("HIT", "lg:min-w-[104px] lg:h-[52px]")}
        {btn("STAND", "lg:min-w-[104px] lg:h-[52px]")}
      </div>
      <div className={cn("grid h-12 gap-2 lg:contents", row2)}>
        {btn("DOUBLE", "lg:min-w-[104px] lg:h-[52px]")}
        {btn("SPLIT", "lg:min-w-[104px] lg:h-[52px]")}
        {surrenderShown && btn("SURRENDER", "lg:min-w-[120px] lg:h-[52px]")}
      </div>
    </div>
  );
}
