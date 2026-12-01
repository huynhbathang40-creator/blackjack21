import { RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { PlayAction } from "../../engine";
import { formatSigned } from "../../lib/format";
import { DealerHand, PlayerHand } from "../components/cards/Hand";
import { Toggle } from "../components/controls/Toggle";
import { BankrollPanel } from "../components/hud/BankrollPanel";
import { CountPanel } from "../components/hud/CountPanel";
import { ShoeIndicator } from "../components/hud/ShoeIndicator";
import { ActionDock } from "../components/table/ActionDock";
import { BetTray } from "../components/table/BetTray";
import { CoachLine } from "../components/table/CoachLine";
import { InsurancePrompt } from "../components/table/InsurancePrompt";
import type { Game } from "../hooks/useRound";
import { useMotionPrefs } from "../hooks/useMotionPrefs";
import { useSettings } from "../hooks/useSettings";

const ACTION_KEYS: Readonly<Record<string, PlayAction>> = { h: "HIT", s: "STAND", d: "DOUBLE", p: "SPLIT", r: "SURRENDER" };
const CHIP_KEYS: Readonly<Record<string, number>> = { "1": 1, "2": 5, "3": 25 };

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName);
}

function isInteractive(el: Element | null): boolean {
  if (!(el instanceof HTMLElement) || el === document.body) return false;
  return el.matches("button, a, input, select, textarea, [role='button'], [role='switch'], [role='tab'], [role='radio'], summary");
}

export function PlayScreen({
  game,
  active,
  overlayOpen,
  onHelp,
}: {
  readonly game: Game;
  readonly active: boolean;
  readonly overlayOpen: boolean;
  readonly onHelp: () => void;
}) {
  const { settings, update } = useSettings();
  const prefs = useMotionPrefs();
  const { state } = game;
  const [pressed, setPressed] = useState<string | null>(null);
  const dealRef = useRef<HTMLButtonElement>(null);
  const hitRef = useRef<HTMLButtonElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);

  // Rules shown on the felt: the next round's rules between rounds, the locked ones mid-round.
  const between = state.phase === "betting" || state.phase === "roundOver";
  const rules = between ? settings.rules : state.rules;
  const surrenderShown = state.rules.surrender === "late" || (between && settings.rules.surrender === "late");

  // ---- Keyboard map (Juniper) ---------------------------------------------------------
  const gameRef = useRef(game);
  useEffect(() => {
    gameRef.current = game;
  });
  useEffect(() => {
    if (!active || overlayOpen) return;
    const press = (k: string) => {
      setPressed(k);
      setTimeout(() => setPressed((p) => (p === k ? null : p)), 100);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const g = gameRef.current;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const action = ACTION_KEYS[key];
      if (action) {
        e.preventDefault();
        press(key.toUpperCase());
        g.act(action);
        return;
      }
      if (key === "y" || key === "n") {
        if (g.state.phase !== "insurance") return;
        e.preventDefault();
        press(key.toUpperCase());
        g.insurance(key === "y");
        return;
      }
      if (key === "Escape") {
        if (g.state.phase === "insurance") g.insurance(false);
        else if (g.celebrate !== null) g.endCelebration();
        return;
      }
      const chip = CHIP_KEYS[key];
      if (chip !== undefined) {
        e.preventDefault();
        g.addChip(chip);
        return;
      }
      if (key === "Backspace") {
        e.preventDefault();
        g.removeChip();
        return;
      }
      if (key === "c") {
        g.readCount();
        return;
      }
      if (key === "?") {
        e.preventDefault();
        onHelp();
        return;
      }
      if ((key === "Enter" || key === " ") && !isInteractive(document.activeElement)) {
        if (g.state.phase === "betting" || g.state.phase === "roundOver") {
          e.preventDefault();
          press("Enter");
          void g.deal();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, overlayOpen, onHelp]);

  // ---- Focus management -------------------------------------------------------------
  const prevPhase = useRef(state.phase);
  useEffect(() => {
    const prev = prevPhase.current;
    prevPhase.current = state.phase;
    if (!active || overlayOpen || prev === state.phase) return;
    const lost = document.activeElement === document.body || document.activeElement === null || !document.activeElement.isConnected;
    if (state.phase === "roundOver") {
      (resetRef.current ?? dealRef.current)?.focus({ preventScroll: true });
    } else if (state.phase === "playerTurn" && lost) {
      hitRef.current?.focus({ preventScroll: true });
    }
  }, [state.phase, active, overlayOpen]);
  // First visit: Deal is focused.
  useEffect(() => {
    if (active && !settings.firstRunDone) dealRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = state.result;
  const handCount = state.player.hands.length;
  const images = !game.shoe.local;
  const slow = game.drawingSlow && state.pendingDraw;
  const showBetTray = between && !game.reshuffling;
  const firstRun = !settings.firstRunDone && state.phase === "betting";

  return (
    <div className="play-grid mx-auto w-full max-w-[1200px] flex-1" data-count={settings.count ? "true" : "false"}>
      <BankrollPanel
        className="area-bank"
        bankroll={state.bankroll ?? 0}
        delta={state.phase === "roundOver" && result ? result.net : null}
        deltaKey={state.roundNumber}
        stats={game.stats}
        prefs={prefs}
      />
      {settings.count && (
        <CountPanel
          className="area-count"
          runningCount={game.runningCount}
          trueCount={game.trueCount}
          decksLeft={game.decksLeft}
          prefs={prefs}
          showCoach={!settings.countCoachSeen}
          onCloseCoach={() => update({ countCoachSeen: true })}
        />
      )}
      <div className="area-tools flex items-center gap-2 self-start">
        <Toggle label="Hint" checked={settings.hint} onChange={(v) => update({ hint: v })} />
        <Toggle label="Count" checked={settings.count} onChange={(v) => update({ count: v })} />
      </div>
      <ShoeIndicator
        className="area-shoe justify-end self-start lg:justify-start"
        shoe={game.shoe}
        decksLeft={game.decksLeft}
        penetration={rules.penetration}
        reshuffling={game.reshuffling}
        newShoe={game.newShoeLabel}
        cutCard={game.cutCardReached}
        glass
      />

      <section className="area-table flex min-h-0 flex-col items-center justify-start gap-2 pt-2 lg:gap-4 lg:pt-6" aria-label="Table">
        <DealerHand
          cards={state.dealer.cards}
          holeRevealed={state.dealer.holeRevealed}
          prefs={prefs}
          images={images}
          slowSlot={Boolean(slow && state.pendingDraw?.target === "dealer")}
          initialDeal
        />
        <div className="flex h-5 items-center lg:h-6" aria-hidden="true">
          <AnimatePresence mode="wait">
            {game.peek && (
              <motion.span
                key={game.peek}
                className="on-felt text-footnote font-semibold text-[var(--text-secondary)]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefs.instant ? 0 : 0.15 }}
                data-testid="peek"
              >
                {game.peek === "checking" ? "Dealer checks for blackjack…" : "No dealer blackjack"}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <p className="felt-print max-w-[22rem] px-4" aria-hidden="true">
          Blackjack pays {rules.blackjackPayout === 1.2 ? "6 to 5" : "3 to 2"} · Dealer {rules.dealerHitsSoft17 ? "hits" : "stands on"} soft 17
          <br />
          Insurance pays 2 to 1
        </p>
        <div className="player-zone mt-1" data-hands={handCount} data-testid="player-zone">
          {state.player.hands.map((h, i) => (
            <PlayerHand
              key={h.id}
              hand={h}
              index={i}
              count={handCount}
              active={state.phase === "playerTurn" && i === state.player.activeHandIndex}
              result={result?.hands[i]}
              prefs={prefs}
              images={images}
              celebrate={game.celebrate === h.id && !prefs.reduced && !prefs.instant}
              slowSlot={Boolean(slow && i === state.player.activeHandIndex && state.pendingDraw?.target !== "dealer")}
              compact={handCount >= 3}
              initialDeal
            />
          ))}
          {handCount === 0 && (
            <div className="flex flex-col items-center gap-2" aria-hidden="true">
              <span className="h-7" />
              <div className="hand flex">
                <span className="card-slot opacity-40" />
              </div>
            </div>
          )}
        </div>
        {result?.insurance && (
          <p className="on-felt num text-subhead font-semibold" data-testid="insurance-result">
            {result.insurance.net > 0 ? `Insurance pays ${formatSigned(result.insurance.net)}` : `Insurance lost ${formatSigned(result.insurance.net)}`}
          </p>
        )}
      </section>

      <div className="area-dock flex flex-col items-center gap-2 pb-[env(safe-area-inset-bottom)]">
        <div className="glass glass-regular w-full !rounded-[var(--r-lg)] p-3 lg:w-auto lg:min-w-[620px] lg:px-5" data-testid="dock">
          {firstRun && (
            <p className="mb-2 text-center text-footnote text-[var(--text-secondary)]" data-testid="first-run">
              Free educational simulator, no real money. Press Deal to start.
            </p>
          )}
          {game.betNote && between && <p className="mb-2 text-center text-footnote">{game.betNote}</p>}
          {game.error && (
            <div className="mb-2 flex items-center justify-center gap-2 text-footnote" role="alert">
              <span>Couldn&rsquo;t draw a card.</span>
              <button type="button" className="btn btn-secondary !min-h-9 text-footnote" onClick={game.retry}>
                <RotateCcw size={14} aria-hidden="true" /> Retry
              </button>
            </div>
          )}
          {showBetTray ? (
            <BetTray game={game} pressed={pressed} dealRef={dealRef} resetRef={resetRef} prefs={prefs} />
          ) : game.reshuffling ? (
            <p className="py-4 text-center text-subhead font-semibold" data-testid="shuffling">
              Shuffling a new shoe&hellip;
            </p>
          ) : state.phase === "insurance" ? (
            <div className="flex flex-col gap-2">
              <CoachLine hint={game.insuranceHint} coach={null} />
              <InsurancePrompt game={game} pressed={pressed} prefs={prefs} />
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <CoachLine hint={game.hint?.text ?? null} coach={game.coach} />
              <ActionDock game={game} pressed={pressed} hitRef={hitRef} surrenderShown={surrenderShown} />
            </div>
          )}
          {between && game.coach && <div className="mt-2"><CoachLine hint={null} coach={game.coach} /></div>}
        </div>
        <p className="min-h-5 text-center text-footnote font-semibold on-felt" aria-hidden="true" data-testid="reason-flash">
          {game.reasonFlash?.text ?? ""}
        </p>
      </div>
    </div>
  );
}
