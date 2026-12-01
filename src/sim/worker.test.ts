import { describe, expect, it } from "vitest";
import { DEFAULT_RULES } from "../engine/rules";
import { basicFlatArm, draftArms } from "./presets";
import type { SimResponse } from "./types";
import { createSimHost } from "./worker";

function host() {
  const msgs: SimResponse[] = [];
  let t = 0;
  const h = createSimHost((m) => msgs.push(m), () => Promise.resolve(), () => (t += 50));
  return { h, msgs };
}

describe("sim worker host", () => {
  it("runs 2 arms, throttles progress, ends with one result per arm", async () => {
    const { h, msgs } = host();
    await h.handle({ type: "run", runId: "r1", arms: draftArms(DEFAULT_RULES, 10_000, 4) });
    const progress = msgs.filter((m) => m.type === "progress");
    const results = msgs.filter((m) => m.type === "result");
    expect(results).toHaveLength(1);
    expect(msgs.at(-1)!.type).toBe("result");
    if (results[0]!.type === "result") expect(results[0]!.results.map((r) => r.armId)).toEqual(["basic-flat", "basic-hilo-ramp"]);
    expect(progress.length).toBeGreaterThan(1);
    expect(progress.length).toBeLessThan(10); // 50 ms clock ticks, 200 ms interval → throttled
    const fractions = progress.map((m) => (m.type === "progress" ? m.progress.fraction : 0));
    expect(fractions).toEqual([...fractions].sort((a, b) => a - b));
    expect(fractions.at(-1)).toBe(1);
  });

  it("honours cancel between chunks", async () => {
    const { h, msgs } = host();
    const p = h.handle({ type: "run", runId: "r2", arms: [basicFlatArm(DEFAULT_RULES, 1_000_000, 1)] });
    await h.handle({ type: "cancel", runId: "r2" });
    await p;
    expect(msgs.at(-1)).toEqual({ type: "cancelled", runId: "r2" });
    expect(msgs.some((m) => m.type === "result")).toBe(false);
  });

  it("a new run cancels the current one", async () => {
    const { h, msgs } = host();
    const p1 = h.handle({ type: "run", runId: "a", arms: [basicFlatArm(DEFAULT_RULES, 1_000_000, 1)] });
    const p2 = h.handle({ type: "run", runId: "b", arms: [basicFlatArm(DEFAULT_RULES, 2000, 1)] });
    await Promise.all([p1, p2]);
    expect(msgs).toContainEqual({ type: "cancelled", runId: "a" });
    expect(msgs.filter((m) => m.type === "result").map((m) => m.runId)).toEqual(["b"]);
  });

  it("reports invalid config as an error message", async () => {
    const { h, msgs } = host();
    const arm = basicFlatArm(DEFAULT_RULES, 10, 1);
    await h.handle({ type: "run", runId: "bad", arms: [arm] });
    expect(msgs).toHaveLength(1);
    expect(msgs[0]).toMatchObject({ type: "error", runId: "bad" });
    await h.handle({ type: "run", runId: "none", arms: [] });
    expect(msgs[1]).toMatchObject({ type: "error", runId: "none" });
  });
});
