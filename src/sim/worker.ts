import { createRun } from "./runner";
import type { SimRequest, SimResponse, SimulationResult } from "./types";

export const CHUNK_ROUNDS = 2000;
export const PROGRESS_INTERVAL_MS = 200;

/**
 * Message loop logic, separated from the worker global so it can be unit-tested.
 * One run at a time: a new `run` cancels the current one first.
 */
export function createSimHost(
  post: (msg: SimResponse) => void,
  yieldFn: () => Promise<void> = () => new Promise((r) => setTimeout(r, 0)),
  clock: () => number = () => performance.now(),
) {
  let current: { runId: string; cancelled: boolean } | null = null;

  async function run(runId: string, arms: SimRequest & { type: "run" }): Promise<void> {
    const token = { runId, cancelled: false };
    if (current) current.cancelled = true;
    current = token;
    try {
      if (arms.arms.length < 1 || arms.arms.length > 4) throw new Error("A run needs 1 to 4 arms");
      const runs = arms.arms.map((a) => createRun(a)); // validates every arm up front
      const totalRounds = arms.arms.reduce((acc, a) => acc + a.config.rounds, 0);
      const results: SimulationResult[] = [];
      let doneBefore = 0;
      let lastPost = -Infinity;
      for (let i = 0; i < runs.length; i++) {
        const r = runs[i]!;
        let finished = false;
        while (!finished) {
          finished = r.step(CHUNK_ROUNDS);
          await yieldFn();
          if (token.cancelled) {
            if (current === token) current = null;
            post({ type: "cancelled", runId });
            return;
          }
          const t = clock();
          if (t - lastPost >= PROGRESS_INTERVAL_MS || finished) {
            lastPost = t;
            const p = r.progress();
            post({
              type: "progress",
              runId,
              progress: {
                ...p,
                armIndex: i,
                armCount: runs.length,
                fraction: (doneBefore + p.roundsDone) / totalRounds,
              },
            });
          }
        }
        results.push(r.result());
        doneBefore += arms.arms[i]!.config.rounds;
      }
      post({ type: "result", runId, results });
    } catch (e) {
      post({ type: "error", runId, message: e instanceof Error ? e.message : String(e) });
    } finally {
      if (current === token) current = null;
    }
  }

  return {
    handle(msg: SimRequest): Promise<void> {
      if (msg.type === "cancel") {
        if (current && current.runId === msg.runId) current.cancelled = true;
        return Promise.resolve();
      }
      return run(msg.runId, msg);
    },
  };
}
