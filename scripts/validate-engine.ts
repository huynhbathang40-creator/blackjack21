/**
 * Engine validation (docs/blackjack/expected-results.md §1–2).
 * Plays N rounds of basic strategy, flat 1 unit, default rules, on a seeded LocalShoe,
 * through the same reducer and runner the app uses.
 *
 *   npx tsx scripts/validate-engine.ts [rounds=1000000] [seed=20261201]
 *
 * Exit code 1 if the edge CI misses -0.39%..-0.32% or BJ frequency is outside 4.6–4.9%.
 */
import { DEFAULT_RULES } from "../src/engine/rules";
import { createRun } from "../src/sim/runner";
import { basicFlatArm } from "../src/sim/presets";

const rounds = Number(process.argv[2] ?? 1_000_000);
const seed = Number(process.argv[3] ?? 20261201);

const run = createRun(basicFlatArm(DEFAULT_RULES, rounds, seed));
const t0 = performance.now();
while (!run.step(50_000)) {
  const p = run.progress();
  if (process.stdout.isTTY) process.stdout.write(`\r${p.roundsDone.toLocaleString("en-US")} / ${rounds.toLocaleString("en-US")}`);
}
const wall = performance.now() - t0;
const r = run.result();
if (process.stdout.isTTY) process.stdout.write("\n");

const pct = (x: number, d = 3) => `${(x * 100).toFixed(d)}%`;
const handsPerSec = (r.handsPlayed / wall) * 1000;

console.log(`Rules: 6D S17 DAS 3:2 late surrender peek, penetration 0.75; seed ${seed}`);
console.log(`Rounds:             ${r.roundsPlayed.toLocaleString("en-US")} (hands incl. splits ${r.handsPlayed.toLocaleString("en-US")})`);
console.log(`Player edge:        ${pct(r.edge)}  (95% CI ${pct(r.edgeCi95.low)} .. ${pct(r.edgeCi95.high)}, SE ${pct(r.edgeSe)})`);
console.log(`SD per round:       ${r.sdPerRound.toFixed(4)} units`);
console.log(`Player blackjack:   ${pct(r.rates.playerBlackjack)} of rounds`);
console.log(`Dealer blackjack:   ${pct(r.rates.dealerBlackjack)} of rounds`);
console.log(`Hand win/push/loss: ${pct(r.rates.win, 2)} / ${pct(r.rates.push, 2)} / ${pct(r.rates.loss, 2)}  surrender ${pct(r.rates.surrender, 2)}`);
console.log(`Doubles/splits:     ${pct(r.rates.double, 2)} / ${pct(r.rates.split, 2)} of rounds`);
console.log(`Mid-round reshuffles: ${r.midRoundReshuffles}`);
console.log(`Speed:              ${Math.round(r.roundsPerSecond).toLocaleString("en-US")} rounds/s, ${Math.round(handsPerSec).toLocaleString("en-US")} hands/s (${(wall / 1000).toFixed(1)} s)`);

const edgeOk = r.edgeCi95.high >= -0.0039 && r.edgeCi95.low <= -0.0032;
const bjOk = r.rates.playerBlackjack >= 0.046 && r.rates.playerBlackjack <= 0.049;
console.log(`Edge CI overlaps -0.39%..-0.32%: ${edgeOk ? "PASS" : "FAIL"}`);
console.log(`BJ frequency in 4.6%..4.9%:      ${bjOk ? "PASS" : "FAIL"}`);
if (!edgeOk || !bjOk) process.exit(1);
