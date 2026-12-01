import { motion } from "motion/react";
import type { SimulationResult } from "../../../sim/types";
import { formatNumber } from "../../../lib/format";
import { useWidth } from "../../hooks/useWidth";
import { ChartCard, DataTable } from "./ChartCard";
import { extent, linearScale, linePath, niceTicks } from "./scale";

const SERIES = ["var(--series-a)", "var(--series-b)"];

/** Bankroll paths: up to 20 thin sample paths per strategy + the bold mean path (screens.md §4.5). */
export function PathChart({ results, animate }: { readonly results: readonly SimulationResult[]; readonly animate: boolean }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const height = width < 640 ? 220 : 320;
  const pad = { l: 48, r: 24, t: 12, b: 32 };
  const usable = results.filter((r) => r.bankrollPaths.mean.length > 1);
  if (usable.length === 0) return null;
  const every = usable[0]!.bankrollPaths.pointEvery;
  const n = Math.max(...usable.map((r) => r.bankrollPaths.mean.length));
  const all = usable.flatMap((r) => [...r.bankrollPaths.paths.flat(), ...r.bankrollPaths.mean]);
  const [lo, hi] = extent(all);
  const yt = niceTicks(lo, hi, 4);
  const xt = niceTicks(0, (n - 1) * every, width < 500 ? 3 : 5);
  const x = linearScale([0, xt.at(-1)!], [pad.l, width - pad.r]);
  const y = linearScale([yt[0]!, yt.at(-1)!], [height - pad.b, pad.t]);
  const pts = (arr: readonly number[]) => arr.map((v, i) => [x(i * every), y(v)] as const);
  const start = usable[0]!.bankrollPaths.startBankroll;
  const horizon = usable[0]!.config.pathRounds;
  const summary = usable
    .map((r, i) => `${String.fromCharCode(65 + i)}: mean ends at ${formatNumber(Math.round(r.bankrollPaths.mean.at(-1)!))} units from ${formatNumber(start)}`)
    .join("; ");
  return (
    <ChartCard
      title="Bankroll paths"
      caption={`Each thin line is one run of ${formatNumber(horizon)} hands starting from ${formatNumber(start)} units; the bold line is their average. Spread between lines is normal luck.`}
      table={
        <DataTable
          head={["Strategy", "Paths", "Mean at end", "Lowest", "Highest"]}
          rows={usable.map((r, i) => {
            const ends = r.bankrollPaths.paths.map((p) => p.at(-1)!);
            return [
              String.fromCharCode(65 + i),
              r.bankrollPaths.paths.length,
              formatNumber(Math.round(r.bankrollPaths.mean.at(-1)!)),
              formatNumber(Math.round(Math.min(...ends))),
              formatNumber(Math.round(Math.max(...ends))),
            ];
          })}
        />
      }
    >
      <div ref={ref} className="w-full">
        <svg width={width} height={height} role="img" aria-label={`Bankroll paths. ${summary}`} className="block overflow-visible">
          {yt.map((t) => (
            <g key={`y${t}`}>
              <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" />
              <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize={12} fill="var(--chart-axis)" className="num">
                {formatNumber(t)}
              </text>
            </g>
          ))}
          {xt.map((t) => (
            <text key={`x${t}`} x={x(t)} y={height - pad.b + 18} textAnchor="middle" fontSize={12} fill="var(--chart-axis)" className="num">
              {t >= 1000 ? `${t / 1000}k` : t}
            </text>
          ))}
          <text x={width - pad.r} y={height - 2} textAnchor="end" fontSize={12} fill="var(--chart-axis)">
            hands
          </text>
          <text x={4} y={pad.t - 2} fontSize={12} fill="var(--chart-axis)">
            units
          </text>
          {usable.map((r, i) => (
            <g key={r.armId}>
              {r.bankrollPaths.paths.map((p, j) => (
                <path key={j} d={linePath(pts(p))} fill="none" stroke={SERIES[i]} strokeOpacity={0.25} strokeWidth={1} />
              ))}
            </g>
          ))}
          {usable.map((r, i) => {
            const p = pts(r.bankrollPaths.mean);
            const end = p.at(-1)!;
            return (
              <g key={`m${r.armId}`}>
                <motion.path
                  d={linePath(p)}
                  fill="none"
                  stroke={SERIES[i]}
                  strokeWidth={2.5}
                  initial={animate ? { pathLength: 0 } : false}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8 }}
                />
                <text x={end[0] + 4} y={end[1] + (i === 0 ? -6 : 14)} fontSize={13} fontWeight={700} fill={SERIES[i]}>
                  {String.fromCharCode(65 + i)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </ChartCard>
  );
}
