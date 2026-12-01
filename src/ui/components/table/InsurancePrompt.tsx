import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { handValue } from "../../../engine";
import { formatUnits } from "../../../lib/format";
import type { Game } from "../../hooks/useRound";
import type { MotionPrefs } from "../../motion/presets";
import { GlassButton } from "../controls/GlassButton";

export function InsurancePrompt({ game, pressed, prefs }: { readonly game: Game; readonly pressed: string | null; readonly prefs: MotionPrefs }) {
  const noRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    noRef.current?.focus({ preventScroll: true });
  }, []);
  const hand = game.state.player.hands[0];
  const evenMoney = hand ? hand.cards.length === 2 && handValue(hand.cards).total === 21 : false;
  const cost = game.state.bet / 2;
  const move = !prefs.instant && !prefs.reduced;
  return (
    <motion.div
      className="flex flex-col items-center gap-2"
      role="group"
      aria-labelledby="insurance-q"
      data-testid="insurance-prompt"
      initial={{ opacity: 0, y: move ? 12 : 0 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefs.instant ? 0 : 0.2 }}
    >
      <p id="insurance-q" className="text-center text-subhead font-semibold">
        {evenMoney ? "Dealer shows an Ace. Even money?" : `Dealer shows an Ace. Insurance costs ${formatUnits(cost)}.`}
      </p>
      <div className="grid w-full grid-cols-2 gap-2 lg:w-auto lg:min-w-[320px]">
        <GlassButton
          reason={game.reasonOf("TAKE_INSURANCE")}
          shortcut="Y"
          pressed={pressed === "Y"}
          onPress={() => game.insurance(true)}
          onDisabledPress={game.flash}
          className="h-[52px]"
          data-testid="insurance-yes"
        >
          {evenMoney ? "Yes, even money" : "Yes, insure"}
        </GlassButton>
        <GlassButton
          ref={noRef}
          reason={game.reasonOf("DECLINE_INSURANCE")}
          shortcut="N"
          pressed={pressed === "N"}
          recommended={Boolean(game.insuranceHint)}
          onPress={() => game.insurance(false)}
          onDisabledPress={game.flash}
          className="h-[52px]"
          data-testid="insurance-no"
        >
          No
        </GlassButton>
      </div>
    </motion.div>
  );
}
