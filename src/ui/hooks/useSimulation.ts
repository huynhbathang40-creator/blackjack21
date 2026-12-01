import { useCallback, useEffect, useRef, useState } from "react";
import type { RulesConfig } from "../../engine";
import { anyJson, isRecord, loadJson, saveJson, STORAGE_KEYS } from "../../lib/storage";
import { draftArms } from "../../sim/presets";
import type { SimProgress, SimRequest, SimResponse, SimulationResult } from "../../sim/types";
import { formatCi, formatNumber, formatPercent } from "../../lib/format";
import { useAnnouncer } from "./useAnnouncer";
import { useLatest } from "./useLatest";
import { getUrlParams, randomSeed } from "./useUrlParams";

export const HAND_OPTIONS = [10_000, 100_000, 1_000_000] as const;
export const DEFAULT_HANDS = 100_000;

export type SimStatus = "idle" | "running" | "done" | "cancelled" | "error";

export interface SimConfigUi {
  readonly hands: number;
  readonly seed: number;
}

interface RunInfo {
  readonly config: SimConfigUi;
  readonly rules: RulesConfig;
}

function parseSim(v: unknown, fallbackSeed: number): SimConfigUi {
  if (!isRecord(v)) return { hands: DEFAULT_HANDS, seed: fallbackSeed };
  const hands = HAND_OPTIONS.includes(v.hands as (typeof HAND_OPTIONS)[number]) ? (v.hands as number) : DEFAULT_HANDS;
  const seed = typeof v.seed === "number" && Number.isInteger(v.seed) && v.seed >= 0 && v.seed <= 0xffffffff ? v.seed : fallbackSeed;
  return { hands, seed };
}

function createWorker(): Worker {
  return new Worker(new URL("../../sim/sim.worker.ts", import.meta.url), { type: "module" });
}

/**
 * Owns one simulation worker (overview §7). Both arms run with the same seed (common random numbers).
 * The run keeps going while the user switches to Play.
 */
export function useSimulation(rules: RulesConfig) {
  const { announce } = useAnnouncer();
  const [config, setConfigState] = useState<SimConfigUi>(() => {
    const urlSeed = getUrlParams().seed;
    const saved = parseSim(loadJson(STORAGE_KEYS.sim, anyJson, null), urlSeed ?? randomSeed());
    // ?seed=N makes the whole app deterministic, including the default simulation seed.
    return urlSeed !== null ? { ...saved, seed: urlSeed } : saved;
  });
  const [status, setStatus] = useState<SimStatus>("idle");
  const [progress, setProgress] = useState<SimProgress | null>(null);
  const [results, setResults] = useState<readonly SimulationResult[] | null>(null);
  const [ran, setRan] = useState<RunInfo | null>(null);
  const [cancelledAt, setCancelledAt] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef<string | null>(null);
  const lastMilestone = useRef(0);
  const cancelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAt = useRef(0);
  const progressRef = useLatest(progress);

  useEffect(() => saveJson(STORAGE_KEYS.sim, config), [config]);

  const onMessage = useCallback(
    (e: MessageEvent<SimResponse>) => {
      const msg = e.data;
      if (msg.runId !== runIdRef.current) return; // stale run
      switch (msg.type) {
        case "progress": {
          setProgress(msg.progress);
          const pct = Math.floor(msg.progress.fraction * 4) * 25;
          if (pct > lastMilestone.current && pct < 100) {
            lastMilestone.current = pct;
            announce(`Simulation ${pct}% done.`, "sim");
          }
          break;
        }
        case "result": {
          runIdRef.current = null;
          setResults(msg.results);
          setStatus("done");
          const [a, b] = msg.results;
          if (a && b) {
            const better = b.edge > a.edge ? "B did better." : b.edge < a.edge ? "A did better." : "";
            announce(
              `Simulation complete. A: player edge ${formatPercent(a.edge)}, 95% CI ${formatCi(a.edgeCi95)}. B: ${formatPercent(b.edge)}, 95% CI ${formatCi(b.edgeCi95)}. ${better}`,
              "sim",
            );
          }
          break;
        }
        case "cancelled": {
          runIdRef.current = null;
          if (cancelTimer.current) clearTimeout(cancelTimer.current);
          setStatus("cancelled");
          break;
        }
        case "error": {
          runIdRef.current = null;
          setError(msg.message);
          setStatus("error");
          announce("The simulation stopped unexpectedly. Your settings are kept.", "sim");
          break;
        }
      }
    },
    [announce],
  );

  const ensureWorker = useCallback((): Worker => {
    if (!workerRef.current) {
      const w = createWorker();
      w.onmessage = onMessage;
      w.onerror = () => {
        runIdRef.current = null;
        setStatus("error");
        setError("Worker error");
      };
      workerRef.current = w;
    }
    return workerRef.current;
  }, [onMessage]);

  useEffect(
    () => () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    },
    [],
  );

  const run = useCallback(() => {
    const w = ensureWorker();
    const runId = `${Date.now()}-${config.seed}`;
    runIdRef.current = runId;
    lastMilestone.current = 0;
    startedAt.current = performance.now();
    setProgress(null);
    setError(null);
    setCancelledAt(null);
    setStatus("running");
    setRan({ config, rules });
    const msg: SimRequest = { type: "run", runId, arms: draftArms(rules, config.hands, config.seed) };
    w.postMessage(msg);
  }, [config, ensureWorker, rules]);

  const cancel = useCallback(() => {
    const runId = runIdRef.current;
    if (!runId || !workerRef.current) return;
    const p = progressRef.current;
    const total = config.hands * 2;
    const done = p ? Math.round(p.fraction * total) : 0;
    setCancelledAt({ done, total });
    announce(`Simulation cancelled at ${formatNumber(done)} hands.`, "sim");
    workerRef.current.postMessage({ type: "cancel", runId } satisfies SimRequest);
    // If the worker doesn't answer within 1 s, replace it (overview §7).
    cancelTimer.current = setTimeout(() => {
      if (runIdRef.current === runId) {
        workerRef.current?.terminate();
        workerRef.current = null;
        runIdRef.current = null;
        setStatus("cancelled");
      }
    }, 1000);
  }, [announce, config.hands, progressRef]);

  const setConfig = useCallback((patch: Partial<SimConfigUi>) => setConfigState((c) => ({ ...c, ...patch })), []);
  const newSeed = useCallback(() => setConfig({ seed: randomSeed() }), [setConfig]);

  const stale =
    status === "done" && ran !== null && (ran.config.hands !== config.hands || ran.config.seed !== config.seed || JSON.stringify(ran.rules) !== JSON.stringify(rules));

  return { config, setConfig, newSeed, status, progress, results, ran, stale, cancelledAt, error, run, cancel };
}

export type Simulation = ReturnType<typeof useSimulation>;
