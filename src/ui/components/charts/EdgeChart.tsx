import { motion } from "motion/react";
import type { SimulationResult } from "../../../sim/types";
import { formatCi, formatPercent } from "../../../lib/format";
import { useWidth } from "../../hooks/useWidth";
import { ChartCard, DataTable } from "./ChartCard";
import { extent, linearScale, niceTicks } from "./scale";

const SERIES = ["var(--series-a)", "var(--series-b)"];

/** Edge per strategy with 95% CI whiskers and a zero line (house edge left of zero). */
export function EdgeChart({ results, animate }: { readonly results: readonly SimulationResult[]; readonly animate: boolean }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const rowH = 44;
  const pad = { l: 28, r: 16, t: 8, b: 28 };
  const h = pad.t + rowH * results.length + pad.b;
  const vals = results.flatMap((r) => [r.edgeCi95.low, r.edgeCi95.high]);
  const [lo, hi] = extent(vals, 0);
  const ticks = niceTicks(lo, hi, width < 420 ? 4 : 6);
  const x = linearScale([ticks[0]!, ticks.at(-1)!], [pad.l, width - pad.r]);
  const label = results.map((r, i) => `${String.fromCharCode(65 + i)} ${formatPercent(r.edge)} (95% CI ${formatCi(r.edgeCi95)})`).join("; ");
  return (
    <ChartCard
      title="Player edge with 95% confidence interval"
      caption="Each bar is the player's edge as a % of initial units bet. The whisker is the 95% confidence interval. Left of zero means the house wins."
      table={
        <DataTable
          head={["Strategy", "Edge", "95% CI", "Hands"]}
          rows={results.map((r, i) => [`${String.fromCharCode(65 + i)}: ${r.label}`, formatPercent(r.edge), formatCi(r.edgeCi95), r.roundsPlayed.toLocaleString("en-US")])}
        />
      }
    >
      <div ref={ref} className="w-full">
        <svg width={width} height={h} role="img" aria-label={`Edge chart. ${label}`} className="block overflow-visible">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={pad.t} y2={h - pad.b} stroke="var(--chart-grid)" />
              <text x={x(t)} y={h - pad.b + 16} textAnchor="middle" fontSize={12} fill="var(--chart-axis)" className="num">
                {formatPercent(t, Math.abs(t) < 0.01 && t !== 0 ? 1 : 0).replace(".0%", "%")}
              </text>
            </g>
          ))}
          <line x1={x(0)} x2={x(0)} y1={pad.t - 4} y2={h - pad.b} stroke="var(--chart-zero)" strokeWidth={1.5} />
          {results.map((r, i) => {
            const cy = pad.t + rowH * i + rowH / 2;
            const x0 = x(0);
            const xe = x(r.edge);
            return (
              <g key={r.armId}>
                <text x={4} y={cy + 4} fontSize={13} fontWeight={700} fill={SERIES[i]}>
                  {String.fromCharCode(65 + i)}
                </text>
                <motion.rect
                  y={cy - 9}
                  height={18}
                  rx={4}
                  fill={SERIES[i]}
                  fillOpacity={0.55}
                  initial={animate ? { x: x0, width: 0 } : false}
                  animate={{ x: Math.min(x0, xe), width: Math.abs(xe - x0) }}
                  transition={{ duration: 0.4 }}
                />
                <motion.g initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: animate ? 0.2 : 0 }}>
                  <line x1={x(r.edgeCi95.low)} x2={x(r.edgeCi95.high)} y1={cy} y2={cy} stroke="var(--text-primary)" strokeWidth={2} />
                  <line x1={x(r.edgeCi95.low)} x2={x(r.edgeCi95.low)} y1={cy - 7} y2={cy + 7} stroke="var(--text-primary)" strokeWidth={2} />
                  <line x1={x(r.edgeCi95.high)} x2={x(r.edgeCi95.high)} y1={cy - 7} y2={cy + 7} stroke="var(--text-primary)" strokeWidth={2} />
                  <circle cx={xe} cy={cy} r={4} fill="var(--text-primary)" />
                </motion.g>
              </g>
            );
          })}
        </svg>
      </div>
    </ChartCard>
  );
}
