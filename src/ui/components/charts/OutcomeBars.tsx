import type { SimulationResult } from "../../../sim/types";
import { formatRate } from "../../../lib/format";
import { ChartCard, DataTable } from "./ChartCard";

/** One 100% stacked bar per strategy: rounds won / pushed / lost (net units per round). */
export function OutcomeBars({ results }: { readonly results: readonly SimulationResult[] }) {
  return (
    <ChartCard
      title="Round outcomes"
      caption="Share of rounds that ended up, level or down in units (splits and doubles count as one round)."
      table={
        <DataTable
          head={["Strategy", "Rounds won", "Pushed", "Lost", "Hands won", "Hands lost", "Blackjack", "Bust", "Surrender"]}
          rows={results.map((r, i) => [
            String.fromCharCode(65 + i),
            formatRate(r.rates.roundWin),
            formatRate(r.rates.roundPush),
            formatRate(r.rates.roundLoss),
            formatRate(r.rates.win),
            formatRate(r.rates.loss),
            formatRate(r.rates.playerBlackjack),
            formatRate(r.rates.bust),
            formatRate(r.rates.surrender),
          ])}
        />
      }
    >
      <div className="flex flex-col gap-4">
        {results.map((r, i) => {
          const segs = [
            { k: "Won", v: r.rates.roundWin, c: "var(--win-solid)" },
            { k: "Push", v: r.rates.roundPush, c: "var(--push-solid)" },
            { k: "Lost", v: r.rates.roundLoss, c: "var(--loss-solid)" },
          ];
          return (
            <div key={r.armId}>
              <p className="mb-1 text-footnote font-semibold">
                <span style={{ color: i === 0 ? "var(--series-a)" : "var(--series-b)" }}>{String.fromCharCode(65 + i)}</span> {r.label}
              </p>
              <div className="flex h-5 gap-0.5 overflow-hidden rounded-[var(--r-xs)]" role="img" aria-label={segs.map((s) => `${s.k} ${formatRate(s.v)}`).join(", ")}>
                {segs.map((s) => (
                  <span key={s.k} style={{ width: `${s.v * 100}%`, backgroundColor: s.c }} />
                ))}
              </div>
              <p className="num mt-1 text-footnote text-[var(--text-secondary)]">
                {segs.map((s) => `${s.k} ${formatRate(s.v)}`).join("  ·  ")}
              </p>
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}
