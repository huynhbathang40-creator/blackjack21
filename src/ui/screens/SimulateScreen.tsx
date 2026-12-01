import { Dices, Play, Square } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { DEFAULT_RAMP } from "../../counting/systems";
import { compareArms } from "../../sim/stats";
import type { SimulationResult } from "../../sim/types";
import { formatCi, formatCompact, formatEta, formatNumber, formatPercent, formatSigned } from "../../lib/format";
import { cn } from "../../lib/utils";
import { EdgeChart } from "../components/charts/EdgeChart";
import { OutcomeBars } from "../components/charts/OutcomeBars";
import { PathChart } from "../components/charts/PathChart";
import { TrueCountChart } from "../components/charts/TrueCountChart";
import { GlassButton } from "../components/controls/GlassButton";
import { SegmentedControl } from "../components/controls/SegmentedControl";
import { AnimatedNumber } from "../components/hud/AnimatedNumber";
import { rulesShortTag, rulesSummary } from "../hooks/settingsModel";
import { useMotionPrefs } from "../hooks/useMotionPrefs";
import { useSettings } from "../hooks/useSettings";
import { HAND_OPTIONS, type Simulation } from "../hooks/useSimulation";

export const SIM_DISCLAIMER = "Simulated results with a 95% confidence interval. The house has the edge under basic strategy. No real money is involved.";

function rampText(): string {
  const steps = DEFAULT_RAMP.steps;
  const first = steps[0];
  const parts = [`TC ${first ? `≤ ${first.tc - 1}` : "any"}: ${DEFAULT_RAMP.base}`];
  steps.forEach((s, i) => parts.push(`TC ${i === steps.length - 1 ? "≥ " : ""}${s.tc > 0 ? "+" : ""}${s.tc}: ${s.units}`));
  return `${parts.join(" · ")} units`;
}

function ArmCard({ which, title, detail }: { readonly which: "A" | "B"; readonly title: string; readonly detail: string }) {
  return (
    <div className="surface-inset relative overflow-hidden p-3 pl-4">
      <span className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: which === "A" ? "var(--series-a)" : "var(--series-b)" }} aria-hidden="true" />
      <p className="label-caps">Strategy {which}</p>
      <p className="text-subhead font-semibold">{title}</p>
      <p className="text-footnote text-[var(--text-secondary)]">{detail}</p>
    </div>
  );
}

function ResultCard({ r, index, animate, delay }: { readonly r: SimulationResult; readonly index: number; readonly animate: boolean; readonly delay: number }) {
  const which = index === 0 ? "A" : "B";
  return (
    <motion.section
      className="glass glass-thick p-5"
      aria-label={`Strategy ${which} result`}
      data-testid={`result-${which}`}
      initial={animate ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay }}
    >
      <p className="flex items-center gap-2 text-subhead font-semibold">
        <span className="size-2.5 rounded-full" style={{ backgroundColor: index === 0 ? "var(--series-a)" : "var(--series-b)" }} aria-hidden="true" />
        {which}: {r.label}
      </p>
      <p className="num mt-1 text-display font-bold tracking-tight">
        <AnimatedNumber value={r.edge} duration={animate ? 0.6 : 0} format={(v) => formatPercent(v)} />
      </p>
      <p className="num text-subhead text-[var(--text-secondary)]">95% CI {formatCi(r.edgeCi95)}</p>
      <p className="mt-1 text-footnote">{r.edge < 0 ? "House edge: the player loses on average." : "Player edge: the player gains on average."}</p>
      <dl className="num mt-3 grid grid-cols-3 gap-2 text-footnote">
        <div>
          <dt className="text-[var(--text-secondary)]">Hands</dt>
          <dd className="font-semibold">{formatNumber(r.roundsPlayed)}</dd>
        </div>
        <div>
          <dt className="text-[var(--text-secondary)]">Units bet</dt>
          <dd className="font-semibold">{formatNumber(Math.round(r.totalWagered))}</dd>
        </div>
        <div>
          <dt className="text-[var(--text-secondary)]">Net units</dt>
          <dd className="font-semibold">{formatSigned(Math.round(r.net * 10) / 10)}</dd>
        </div>
      </dl>
    </motion.section>
  );
}

function verdict(a: SimulationResult, b: SimulationResult): string {
  const overlap = a.edgeCi95.low <= b.edgeCi95.high && b.edgeCi95.low <= a.edgeCi95.high;
  if (overlap) return "Not enough hands to tell these apart. Try more hands.";
  const c = compareArms(a, b);
  const better = c.diffEdge > 0 ? "B beat A" : "A beat B";
  const ci = c.diffEdge > 0 ? c.ci95 : { low: -c.ci95.high, high: -c.ci95.low };
  return `${better} by ${formatPercent(Math.abs(c.diffEdge)).replace("+", "")} of units bet (95% CI ${formatCi(ci)}).`;
}

export function SimulateScreen({ sim, onEditRules }: { readonly sim: Simulation; readonly onEditRules: () => void }) {
  const { settings } = useSettings();
  const prefs = useMotionPrefs();
  const seedId = useId();
  const [seedText, setSeedText] = useState(String(sim.config.seed));
  const [seedFor, setSeedFor] = useState(sim.config.seed);
  if (seedFor !== sim.config.seed) {
    setSeedFor(sim.config.seed);
    setSeedText(String(sim.config.seed));
  }
  const seedValid = /^\d{1,10}$/.test(seedText) && Number(seedText) <= 0xffffffff;
  const running = sim.status === "running";
  const resultsRef = useRef<HTMLHeadingElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const animate = !prefs.instant && !prefs.reduced;

  useEffect(() => {
    if (sim.status === "done") resultsRef.current?.focus();
    if (sim.status === "running") cancelRef.current?.focus();
  }, [sim.status]);

  // Esc cancels while running (only shortcut on this tab).
  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") sim.cancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, sim]);

  const p = sim.progress;
  const total = sim.config.hands * 2;
  const done = p ? Math.round(p.fraction * total) : 0;
  const results = sim.results;
  const [a, b] = results ?? [];
  const ranMeta = sim.ran;

  return (
    <div className="mx-auto grid w-full max-w-[1200px] gap-4 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start lg:gap-6">
      <section className="glass glass-regular flex flex-col gap-3 p-4 lg:sticky lg:top-4 lg:p-5" aria-labelledby="sim-config-h">
        <h2 id="sim-config-h" className="text-title3 font-semibold">
          Compare two strategies
        </h2>
        <p className="text-footnote text-[var(--text-secondary)]">Same shuffled cards for A and B, so the comparison is fair.</p>
        <ArmCard which="A" title="Basic strategy, flat 1 unit" detail="Plays the basic-strategy chart and always bets 1 unit." />
        <ArmCard which="B" title="Basic strategy + Hi-Lo bet spread" detail={`Same play; bets by true count: ${rampText()}.`} />
        <div className="flex flex-col gap-1">
          <span className="text-footnote font-semibold" id={`${seedId}-hands`}>
            Hands per strategy
          </span>
          <SegmentedControl
            label="Hands per strategy"
            options={HAND_OPTIONS.map((h) => ({ value: h, label: formatCompact(h) }))}
            value={sim.config.hands}
            onChange={(h) => sim.setConfig({ hands: h })}
            disabled={running}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={seedId} className="text-footnote font-semibold">
            Seed
          </label>
          <div className="flex gap-2">
            <input
              id={seedId}
              className="field min-w-0 flex-1"
              inputMode="numeric"
              value={seedText}
              disabled={running}
              aria-invalid={!seedValid || undefined}
              aria-describedby={!seedValid ? `${seedId}-err` : undefined}
              onChange={(e) => {
                const t = e.target.value.trim();
                setSeedText(t);
                if (/^\d{1,10}$/.test(t) && Number(t) <= 0xffffffff) {
                  setSeedFor(Number(t));
                  sim.setConfig({ seed: Number(t) });
                }
              }}
              data-testid="seed-input"
            />
            <GlassButton onPress={sim.newSeed} reason={running ? "Wait for the run to finish" : null} data-testid="new-seed">
              <Dices size={18} aria-hidden="true" /> New seed
            </GlassButton>
          </div>
          {!seedValid && (
            <p id={`${seedId}-err`} className="text-footnote font-semibold text-loss-fg">
              Enter a whole number from 0 to 4,294,967,295
            </p>
          )}
        </div>
        <div className="surface-inset p-3 text-footnote">
          <p className="label-caps">Table rules</p>
          <p className="mt-0.5">{rulesSummary(settings.rules)}</p>
          <button type="button" className="mt-1 min-h-11 font-semibold text-brand-fg underline-offset-2 hover:underline" onClick={onEditRules}>
            Edit in Settings
          </button>
        </div>
        {running ? (
          <GlassButton ref={cancelRef} onPress={sim.cancel} className="h-[52px]" data-testid="sim-cancel">
            <Square size={16} aria-hidden="true" /> Cancel
          </GlassButton>
        ) : (
          <GlassButton
            variant="primary"
            onPress={sim.run}
            reason={seedValid ? null : "Fix the seed field"}
            className="h-[52px]"
            data-testid="sim-run"
          >
            <Play size={16} aria-hidden="true" /> {sim.status === "idle" ? "Run simulation" : "Run again"}
          </GlassButton>
        )}
        {running && (
          <div className="flex flex-col gap-1.5" data-testid="sim-progress">
            <div
              className="track"
              role="progressbar"
              aria-label="Simulation progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((p?.fraction ?? 0) * 100)}
            >
              <span className="fill transition-transform duration-quick" style={{ transform: `scaleX(${p?.fraction ?? 0})` }} />
            </div>
            <p className="num text-footnote text-[var(--text-secondary)]">
              {formatNumber(done)} / {formatNumber(total)} hands · {Math.round((p?.fraction ?? 0) * 100)}%
              {p && p.roundsPerSecond > 0 ? ` · ${formatNumber(Math.round(p.roundsPerSecond / 1000) * 1000)} hands/s` : ""}
              {p && p.elapsedMs > 1000 && p.roundsPerSecond > 0 ? ` · ${formatEta(((total - done) / p.roundsPerSecond) * 1000)}` : ""}
            </p>
            <p className="num text-footnote text-[var(--text-secondary)]">Seed {sim.config.seed}</p>
          </div>
        )}
      </section>

      <div className="flex min-w-0 flex-col gap-4" aria-live="off">
        {sim.status === "cancelled" && sim.cancelledAt && (
          <p className="glass glass-thick p-4 text-subhead" data-testid="sim-cancelled">
            Cancelled at {formatNumber(sim.cancelledAt.done)} of {formatNumber(sim.cancelledAt.total)} hands.
          </p>
        )}
        {sim.status === "error" && (
          <div className="glass glass-thick flex flex-col items-start gap-3 p-4" role="alert">
            <p className="text-subhead">The simulation stopped unexpectedly. Your settings are kept.</p>
            <GlassButton onPress={sim.run}>Run again (same seed)</GlassButton>
          </div>
        )}
        {!results && sim.status !== "error" && (
          <section className="glass glass-thick p-5" data-testid="sim-empty">
            <h2 className="text-title3 font-semibold">What this shows</h2>
            <p className="mt-2 text-subhead text-[var(--text-secondary)]">
              Run both strategies on the same shuffled shoes and see each one&rsquo;s edge with a 95% confidence interval, how often rounds are won, and how a bankroll moves. More hands give narrower intervals.
            </p>
            <div className="mt-4 h-32 rounded-[var(--r-md)] bg-tint-hover skeleton-pulse" aria-hidden="true" />
          </section>
        )}
        {results && a && b && (
          <div className={cn("flex flex-col gap-4", sim.stale && "stale")} data-testid="sim-results">
            <div className="flex flex-col gap-1">
              <h2 ref={resultsRef} tabIndex={-1} className="text-title1 font-bold tracking-tight outline-none">
                Results
              </h2>
              {ranMeta && (
                <p className="num text-footnote on-felt text-[var(--text-secondary)]">
                  Seed {ranMeta.config.seed} · {formatNumber(ranMeta.config.hands)} hands each · {rulesShortTag(ranMeta.rules)}
                </p>
              )}
              {sim.stale && (
                <p className="text-footnote font-semibold on-felt-strong" data-testid="sim-stale">
                  Settings changed. Run again to update.
                </p>
              )}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <ResultCard r={a} index={0} animate={animate} delay={0} />
              <ResultCard r={b} index={1} animate={animate} delay={animate ? 0.12 : 0} />
            </div>
            <motion.p
              className="glass glass-thick p-4 text-body font-semibold"
              data-testid="sim-verdict"
              initial={animate ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ delay: animate ? 0.24 : 0 }}
            >
              {verdict(a, b)}
            </motion.p>
            <p className="text-footnote on-felt text-[var(--text-secondary)]" data-testid="sim-disclaimer">
              {SIM_DISCLAIMER}
            </p>
            <div className="grid gap-4 xl:grid-cols-2">
              <EdgeChart results={results} animate={animate} />
              <OutcomeBars results={results} />
            </div>
            <PathChart results={results} animate={animate} />
            <TrueCountChart result={b} />
          </div>
        )}
      </div>
    </div>
  );
}
