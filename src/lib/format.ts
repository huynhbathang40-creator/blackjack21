/** Number formatting for units and percentages. No currency symbols anywhere (US-08, US-12). */

const intFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const unitFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** "1,000" / "12.5". */
export function formatNumber(n: number): string {
  return Number.isInteger(n) ? intFmt.format(n) : unitFmt.format(n);
}

/** "1,000 units" / "1 unit". */
export function formatUnits(n: number): string {
  return `${formatNumber(n)} ${Math.abs(n) === 1 ? "unit" : "units"}`;
}

/** Signed with a real minus sign: "+2", "−1", "0". */
export function formatSigned(n: number): string {
  if (n === 0) return "0";
  return `${n > 0 ? "+" : "−"}${formatNumber(Math.abs(n))}`;
}

/** Fraction → signed percent: -0.0052 → "−0.52%". */
export function formatPercent(fraction: number, digits = 2): string {
  const v = fraction * 100;
  const rounded = Number(v.toFixed(digits));
  if (rounded === 0) return `${(0).toFixed(digits)}%`;
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded).toFixed(digits)}%`;
}

/** Unsigned percent for rates: 0.4237 → "42.4%". */
export function formatRate(fraction: number, digits = 1): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

/** "−0.61% to −0.43%". */
export function formatCi(ci: { readonly low: number; readonly high: number }, digits = 2): string {
  return `${formatPercent(ci.low, digits)} to ${formatPercent(ci.high, digits)}`;
}

/** 100000 → "100k", 1000000 → "1M". */
export function formatCompact(n: number): string {
  if (n >= 1_000_000 && n % 1_000_000 === 0) return `${n / 1_000_000}M`;
  if (n >= 1000 && n % 1000 === 0) return `${n / 1000}k`;
  return intFmt.format(n);
}

/** "about 3 s left" / "about 2 min left". */
export function formatEta(ms: number): string {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 90) return `about ${s} s left`;
  return `about ${Math.round(s / 60)} min left`;
}
