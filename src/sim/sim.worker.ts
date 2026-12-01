/// <reference lib="webworker" />
// Message loop only; all logic lives in runner.ts / worker.ts (unit-tested without a worker).
import { createSimHost } from "./worker";
import type { SimRequest, SimResponse } from "./types";

declare const self: DedicatedWorkerGlobalScope;

const host = createSimHost((msg: SimResponse) => self.postMessage(msg));

self.onmessage = (e: MessageEvent<SimRequest>) => {
  void host.handle(e.data);
};
