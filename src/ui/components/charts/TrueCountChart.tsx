import type { SimulationResult } from "../../../sim/types";
import { formatCi, formatPercent, formatRate } from "../../../lib/format";
import { useWidth } from "../../hooks/useWidth";
import { ChartCard, DataTable } from "./ChartCard";
import { linearScale, niceTicks } from "./scale";

/** Strategy B's edge by true count (floored, before the deal) with 95% CIs, plus how often each TC occurs. */
export function TrueCountChart({ result }: { readonly result: SimulationResult }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const buckets = (result.byTrueCount ?? []).filter((b) => b.rounds >= 200);
  if (buckets.length === 0) return null;
  const height = 260;
  const pad = { l: 48, r: 12, t: 12, b: 28 };
  const freqH = 50;
  const edgeBottom = height - pad.b - freqH - 16;
  // Clamp very wide CIs (rare buckets) so the chart stays readable.
  const lo = Math.max(-0.15, Math.min(...buckets.map((b) => b.ci95.low), 0));
  const hi = Math.min(0.15, Math.max(...buckets.map((b) => b.ci95.high), 0));
  const yt = niceTicks(lo, hi, 4);
  const y = linearScale([yt[0]!, yt.at(-1)!], [edgeBottom, pad.t]);
  const band = (width - pad.l - pad.r) / buckets.length;
  const cx = (i: number) => pad.l + band * i + band / 2;
  const maxF = Math.max(...buckets.map((b) => b.frequency));
  const fy = linearScale([0, maxF], [height - pad.b, height - pad.b - freqH]);
  const clampY = (v: number) => y(Math.max(yt[0]!, Math.min(yt.at(-1)!, v)));
  return (
    <ChartCard
      title="Strategy B: edge by true count"
      caption="Dots show B's edge at each true count (before the deal) with 95% intervals; bars show how often each count happened. The bet spread raises bets when the count is high."
      table={
        <DataTable
          head={["True count", "Rounds", "Share", "Edge", "95% CI"]}
          rows={(result.byTrueCount ?? []).map((b) => [
            b.tc > 0 ? `+${b.tc}` : String(b.tc),
            b.rounds.toLocaleString("en-US"),
            formatRate(b.frequency),
            formatPercent(b.edge),
            formatCi(b.ci95),
          ])}
        />
      }
    >
      <div ref={ref} className="w-full">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Edge by true count for strategy B. ${buckets.map((b) => `TC ${b.tc}: ${formatPercent(b.edge, 1)}`).join(", ")}`}
          className="block overflow-visible"
        >
          {yt.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--chart-zero)" : "var(--chart-grid)"} strokeWidth={t === 0 ? 1.5 : 1} />
              <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize={12} fill="var(--chart-axis)" className="num">
                {formatPercent(t, 0)}
              </text>
            </g>
          ))}
          {buckets.map((b, i) => (
            <g key={b.tc}>
              <line x1={cx(i)} x2={cx(i)} y1={clampY(b.ci95.low)} y2={clampY(b.ci95.high)} stroke="var(--series-b)" strokeWidth={2} />
              <circle cx={cx(i)} cy={clampY(b.edge)} r={4} fill="var(--series-b)" />
              <rect x={cx(i) - Math.min(14, band * 0.35)} width={Math.min(28, band * 0.7)} y={fy(b.frequency)} height={height - pad.b - fy(b.frequency)} rx={2} fill="var(--chart-grid)" />
              <text x={cx(i)} y={height - pad.b + 16} textAnchor="middle" fontSize={12} fill="var(--chart-axis)" className="num">
                {b.tc > 0 ? `+${b.tc}` : b.tc}
              </text>
            </g>
          ))}
          <text x={4} y={height - pad.b - freqH / 2} fontSize={11} fill="var(--chart-axis)">
            share
          </text>
        </svg>
      </div>
    </ChartCard>
  );
}
