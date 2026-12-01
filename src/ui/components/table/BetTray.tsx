import { AnimatePresence, motion } from "motion/react";
import type { RefObject } from "react";
import { formatNumber } from "../../../lib/format";
import { chipReason, chipStack, CHIP_VALUES } from "../../game/reasons";
import type { Game } from "../../hooks/useRound";
import { spring, type MotionPrefs } from "../../motion/presets";
import { Chip } from "../controls/Chip";
import { GlassButton } from "../controls/GlassButton";
import { AnimatedNumber } from "../hud/AnimatedNumber";

const CHIP_KEYS: Readonly<Record<number, string | undefined>> = { 1: "1", 5: "2", 25: "3" };

export function BetTray({
  game,
  pressed,
  dealRef,
  resetRef,
  prefs,
}: {
  readonly game: Game;
  readonly pressed: string | null;
  readonly dealRef: RefObject<HTMLButtonElement | null>;
  readonly resetRef: RefObject<HTMLButtonElement | null>;
  readonly prefs: MotionPrefs;
}) {
  const bankroll = game.state.bankroll ?? Infinity;
  const out = bankroll < 1;
  const stack = chipStack(game.betDraft).slice(0, 8);
  const locked = Boolean(game.busy);
  const roundOver = game.state.phase === "roundOver";

  if (out) {
    return (
      <div className="flex flex-col items-center gap-3 py-1 text-center" data-testid="out-of-units">
        <p className="text-subhead font-semibold">You&rsquo;re out of units. It&rsquo;s only practice.</p>
        <GlassButton ref={resetRef} variant="primary" onPress={() => game.resetBankroll()} className="h-[52px] w-full lg:w-64" wrapperClassName="w-full lg:w-auto">
          Reset bankroll
        </GlassButton>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
      <div className="flex items-center justify-center gap-3">
        <div
          className="surface-inset relative grid size-14 place-items-center rounded-full border-dashed lg:size-16"
          role="status"
          aria-label={`Bet ${formatNumber(game.betDraft)} units`}
          data-testid="bet-spot"
        >
          <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
            <AnimatePresence>
              {stack.map((v, i) => (
                <motion.span
                  key={`${i}-${v}`}
                  className="chip absolute !size-9 !text-[0px] pointer-events-none"
                  data-value={v}
                  style={{ translate: `0 ${-i * 3}px` }}
                  initial={prefs.instant ? false : prefs.reduced ? { opacity: 0 } : { opacity: 0, y: -16 }}
                  animate={{ opacity: 0.55, y: 0 }}
                  exit={{ opacity: 0, y: prefs.reduced ? 0 : -12 }}
                  transition={prefs.reduced ? { duration: 0.15 } : spring.snappy}
                />
              ))}
            </AnimatePresence>
          </span>
          <AnimatedNumber
            value={game.betDraft}
            duration={prefs.instant || prefs.reduced ? 0 : 0.15}
            format={(n) => formatNumber(Math.round(n))}
            className="num relative text-title3 font-bold [text-shadow:0_1px_2px_rgba(0,0,0,.6)]"
          />
        </div>
        <GlassButton
          onPress={game.clearBet}
          reason={game.betDraft === 0 ? "No bet to clear" : null}
          onDisabledPress={game.flash}
          aria-label="Clear bet"
          data-testid="clear-bet"
        >
          Clear
        </GlassButton>
      </div>
      <div className="flex items-center justify-center gap-3 lg:gap-4" role="group" aria-label="Chips">
        {CHIP_VALUES.map((v) => {
          const key = CHIP_KEYS[v];
          return (
            <Chip
              key={v}
              value={v}
              reason={chipReason(v, game.betDraft, bankroll, locked)}
              onAdd={() => game.addChip(v)}
              onDisabledPress={game.flash}
              {...(key ? { shortcut: key } : {})}
            />
          );
        })}
      </div>
      <GlassButton
        ref={dealRef}
        variant="primary"
        reason={game.reasonOf("DEAL")}
        pressed={pressed === "Enter"}
        onPress={() => void game.deal()}
        onDisabledPress={game.flash}
        className="h-[52px] lg:min-w-[180px]"
        wrapperClassName="w-full lg:w-auto"
        data-testid="deal"
      >
        {roundOver ? "Deal next hand" : "Deal"}
      </GlassButton>
    </div>
  );
}
