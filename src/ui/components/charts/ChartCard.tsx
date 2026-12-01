import { useId, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";

/** Glass-thick chart panel with title, plain-language caption and a "Show as table" alternative. */
export function ChartCard({
  title,
  caption,
  table,
  children,
  className,
}: {
  readonly title: string;
  readonly caption: string;
  readonly table: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
}) {
  const [showTable, setShowTable] = useState(false);
  const id = useId();
  return (
    <section className={cn("glass glass-thick min-w-0 p-4 lg:p-5", className)} aria-labelledby={`${id}-t`}>
      <h3 id={`${id}-t`} className="text-subhead font-semibold">
        {title}
      </h3>
      <div className="mt-2">{children}</div>
      <p className="mt-2 text-footnote text-[var(--text-secondary)]">{caption}</p>
      <button
        type="button"
        className="mt-1 min-h-11 text-footnote font-semibold text-brand-fg underline-offset-2 hover:underline"
        aria-expanded={showTable}
        aria-controls={`${id}-table`}
        onClick={() => setShowTable((s) => !s)}
      >
        {showTable ? "Hide table" : "Show as table"}
      </button>
      {showTable && (
        <div id={`${id}-table`} className="mt-1 overflow-x-auto">
          {table}
        </div>
      )}
    </section>
  );
}

export function DataTable({ head, rows }: { readonly head: readonly string[]; readonly rows: readonly (readonly ReactNode[])[] }) {
  return (
    <table className="num w-full text-left text-footnote">
      <thead>
        <tr className="border-b border-glass-border">
          {head.map((h) => (
            <th key={h} scope="col" className="py-1.5 pr-3 font-semibold text-[var(--text-secondary)]">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-glass-border last:border-0">
            {r.map((c, j) => (
              <td key={j} className="py-1.5 pr-3">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
