import type { ReactNode } from "react";
import { Keyboard } from "lucide-react";
import { DECK_OPTIONS, UI_PENETRATION, type ThemeSetting } from "../hooks/settingsModel";
import { useSettings } from "../hooks/useSettings";
import type { Game } from "../hooks/useRound";
import type { GameSpeed } from "../motion/presets";
import { ConfirmButton } from "../components/controls/ConfirmButton";
import { SegmentedControl } from "../components/controls/SegmentedControl";
import { Toggle } from "../components/controls/Toggle";
import { AboutContent } from "./Disclaimer";

function Group({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section className="mt-6 first:mt-2" aria-label={title}>
      <h3 className="label-caps mb-2">{title}</h3>
      <div className="flex flex-col divide-y divide-glass-border">{children}</div>
    </section>
  );
}

function Row({ label, help, children }: { readonly label: string; readonly help?: string; readonly children: ReactNode }) {
  return (
    <div className="flex min-h-[52px] flex-col gap-2 py-2.5">
      <div>
        <p className="text-subhead font-semibold">{label}</p>
        {help && <p className="text-footnote text-[var(--text-secondary)]">{help}</p>}
      </div>
      {children}
    </div>
  );
}

export function SettingsContent({ game, onHelp }: { readonly game: Game; readonly onHelp: () => void }) {
  const { settings, setRules, update, restoreDefaultRules } = useSettings();
  const r = settings.rules;
  const midRound = game.state.phase !== "betting" && game.state.phase !== "roundOver";
  const pen = Math.round(r.penetration * 100);
  return (
    <div>
      {midRound && (
        <p className="surface-inset mt-1 p-3 text-footnote font-semibold" role="status" data-testid="rules-next-round">
          Changes apply from the next round.
        </p>
      )}
      <Group title="Rules">
        <Row label="Decks" help="Changing decks shuffles a new shoe.">
          <SegmentedControl label="Decks" options={DECK_OPTIONS.map((d) => ({ value: d, label: String(d) }))} value={r.decks} onChange={(d) => setRules({ decks: d })} />
        </Row>
        <Row label="Dealer on soft 17">
          <SegmentedControl
            label="Dealer on soft 17"
            options={[
              { value: "S17", label: "Stands (S17)" },
              { value: "H17", label: "Hits (H17)" },
            ]}
            value={r.dealerHitsSoft17 ? "H17" : "S17"}
            onChange={(v) => setRules({ dealerHitsSoft17: v === "H17" })}
          />
        </Row>
        <Row label="Blackjack pays">
          <SegmentedControl
            label="Blackjack pays"
            options={[
              { value: "3:2", label: "3 to 2" },
              { value: "6:5", label: "6 to 5" },
            ]}
            value={r.blackjackPayout === 1.2 ? "6:5" : "3:2"}
            onChange={(v) => setRules({ blackjackPayout: v === "6:5" ? 1.2 : 1.5 })}
          />
        </Row>
        <Row label="Late surrender">
          <Toggle label={r.surrender === "late" ? "On" : "Off"} checked={r.surrender === "late"} onChange={(v) => setRules({ surrender: v ? "late" : "none" })} glass={false} className="surface-inset self-start" />
        </Row>
        <Row label="Double after split">
          <Toggle label={r.doubleAfterSplit ? "On" : "Off"} checked={r.doubleAfterSplit} onChange={(v) => setRules({ doubleAfterSplit: v })} glass={false} className="surface-inset self-start" />
        </Row>
        <Row label={`Penetration: ${pen}%`} help="How much of the shoe is dealt before the reshuffle.">
          <input
            type="range"
            className="range"
            min={UI_PENETRATION.min * 100}
            max={UI_PENETRATION.max * 100}
            step={UI_PENETRATION.step * 100}
            value={pen}
            aria-label="Penetration"
            aria-valuetext={`${pen}%`}
            onChange={(e) => setRules({ penetration: Number(e.target.value) / 100 })}
          />
        </Row>
      </Group>

      <Group title="Table speed">
        <Row label="Animation speed" help="Instant shows results with no animation.">
          <SegmentedControl<GameSpeed>
            label="Animation speed"
            options={[
              { value: "normal", label: "Normal" },
              { value: "fast", label: "Fast" },
              { value: "instant", label: "Instant" },
            ]}
            value={settings.speed}
            onChange={(v) => update({ speed: v })}
          />
        </Row>
      </Group>

      <Group title="Appearance">
        <Row label="Theme">
          <SegmentedControl<ThemeSetting>
            label="Theme"
            options={[
              { value: "dark", label: "Dark" },
              { value: "light", label: "Light" },
              { value: "system", label: "System" },
            ]}
            value={settings.theme}
            onChange={(v) => update({ theme: v })}
          />
        </Row>
      </Group>

      <Group title="Cards">
        <Row label={game.shoe.local ? "Cards: local shoe" : "Cards: online card server"} help={game.shoe.local ? "A built-in shuffled shoe deals the cards." : "Cards are drawn from deckofcardsapi.com."}>
          {game.shoe.fellBack && (
            <button type="button" className="btn btn-secondary self-start" onClick={game.tryOnlineAgain}>
              Try online again
            </button>
          )}
        </Row>
      </Group>

      <Group title="Resets">
        <div className="flex flex-col gap-2 py-2.5">
          <ConfirmButton
            label="Reset bankroll"
            question="Reset bankroll to 1,000 units?"
            onConfirm={() => game.resetBankroll()}
            reason={midRound ? "Finish this round first" : null}
            testId="reset-bankroll"
          />
          <ConfirmButton label="New shoe" question="Shuffle a new shoe?" onConfirm={game.newShoe} testId="new-shoe" />
          <ConfirmButton label="Restore default rules" question="Restore the default rules?" onConfirm={restoreDefaultRules} testId="restore-rules" />
        </div>
      </Group>

      <Group title="Shortcuts">
        <div className="py-2.5">
          <button type="button" className="btn btn-secondary" onClick={onHelp}>
            <Keyboard size={18} aria-hidden="true" /> Keyboard shortcuts
          </button>
        </div>
      </Group>

      <Group title="About">
        <div className="py-2.5">
          <AboutContent />
        </div>
      </Group>
    </div>
  );
}
