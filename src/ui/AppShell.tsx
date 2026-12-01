import { Settings as Gear } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import { Toast } from "./components/feedback/Toast";
import { Sheet } from "./components/overlay/Sheet";
import { AnnouncerProvider } from "./hooks/AnnouncerProvider";
import { SettingsProvider } from "./hooks/SettingsProvider";
import { useMotionPrefs } from "./hooks/useMotionPrefs";
import { useRound } from "./hooks/useRound";
import { useSettings } from "./hooks/useSettings";
import { useSimulation } from "./hooks/useSimulation";
import { spring } from "./motion/presets";
import { AboutContent, DisclaimerText } from "./screens/Disclaimer";
import { HelpContent } from "./screens/HelpContent";
import { PlayScreen } from "./screens/PlayScreen";
import { SettingsContent } from "./screens/SettingsContent";
import { SimulateScreen } from "./screens/SimulateScreen";

type View = "play" | "simulate";
type Overlay = "settings" | "help" | "about" | null;

function Shell() {
  const { settings } = useSettings();
  const prefs = useMotionPrefs();
  const [view, setView] = useState<View>("play");
  const [overlay, setOverlay] = useState<Overlay>(null);
  const game = useRound({ paused: overlay !== null });
  const sim = useSimulation(settings.rules);
  const tabRefs = useRef<Record<View, HTMLButtonElement | null>>({ play: null, simulate: null });

  const openHelp = useCallback(() => setOverlay("help"), []);
  const simLabel = sim.status === "running" ? `Simulate ${Math.round((sim.progress?.fraction ?? 0) * 100)}%` : "Simulate";

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const next: View = e.key === "Home" ? "play" : e.key === "End" ? "simulate" : view === "play" ? "simulate" : "play";
    setView(next);
    tabRefs.current[next]?.focus();
  };

  const tab = (v: View, label: string) => (
    <button
      ref={(el) => {
        tabRefs.current[v] = el;
      }}
      type="button"
      role="tab"
      id={`tab-${v}`}
      aria-selected={view === v}
      aria-controls={`panel-${v}`}
      tabIndex={view === v ? 0 : -1}
      onClick={() => setView(v)}
      className="relative h-11 min-w-24 rounded-full px-4 text-subhead font-semibold"
      data-testid={`tab-${v}`}
    >
      {view === v && (
        <motion.span layoutId="mode-thumb" className="absolute inset-0 rounded-full bg-tint-pressed shadow-panel-sm" transition={spring.snappy} aria-hidden="true" />
      )}
      <span className={view === v ? "relative" : "relative text-[var(--text-secondary)]"}>{label}</span>
    </button>
  );

  return (
    <div className="felt flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-[1200px] items-center gap-3 px-4 pt-[max(8px,env(safe-area-inset-top))] pb-2 lg:px-8">
        <h1 className="on-felt-strong flex-1 text-subhead font-semibold leading-tight">
          <span className="hidden sm:inline">Blackjack </span>
          <span className="sm:hidden sr-only">Blackjack </span>Strategy Lab
        </h1>
        <div role="tablist" aria-label="Mode" className="glass glass-thin flex rounded-full p-0" onKeyDown={onTabKey}>
          {tab("play", "Play")}
          {tab("simulate", simLabel)}
        </div>
        <div className="flex flex-1 justify-end">
          <button
            type="button"
            className="btn btn-secondary !p-0"
            aria-label="Settings"
            onClick={() => setOverlay("settings")}
            data-testid="open-settings"
          >
            <Gear size={20} aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col px-4 pb-2 lg:px-8">
        <div role="tabpanel" id="panel-play" aria-labelledby="tab-play" hidden={view !== "play"} className="flex flex-1 flex-col">
          <PlayScreen game={game} active={view === "play"} overlayOpen={overlay !== null} onHelp={openHelp} />
        </div>
        <div role="tabpanel" id="panel-simulate" aria-labelledby="tab-simulate" hidden={view !== "simulate"} className="flex flex-1 flex-col pt-2">
          <SimulateScreen sim={sim} onEditRules={() => setOverlay("settings")} />
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[1200px] px-4 pt-2 pb-[max(16px,env(safe-area-inset-bottom))] text-center lg:px-8" data-testid="footer">
        <DisclaimerText className="on-felt mx-auto max-w-3xl text-footnote text-[var(--text-secondary)]" />
        <button type="button" className="on-felt mt-1 min-h-11 text-footnote font-semibold underline underline-offset-2" onClick={() => setOverlay("about")}>
          About this app
        </button>
      </footer>

      <Sheet open={overlay === "settings"} onOpenChange={(o) => setOverlay(o ? "settings" : null)} title="Settings" description="Table rules, speed, appearance and resets. Changes save automatically.">
        <SettingsContent game={game} onHelp={openHelp} />
      </Sheet>
      <Sheet open={overlay === "help"} onOpenChange={(o) => setOverlay(o ? "help" : null)} title="Keyboard shortcuts" variant="center">
        <HelpContent />
      </Sheet>
      <Sheet open={overlay === "about"} onOpenChange={(o) => setOverlay(o ? "about" : null)} title="About Blackjack Strategy Lab" variant="center">
        <AboutContent />
      </Sheet>
      <Toast message={game.toast} onClose={game.dismissToast} prefs={prefs} />
    </div>
  );
}

export function AppShell() {
  return (
    <MotionConfig reducedMotion="user">
      <SettingsProvider>
        <AnnouncerProvider>
          <Shell />
        </AnnouncerProvider>
      </SettingsProvider>
    </MotionConfig>
  );
}
