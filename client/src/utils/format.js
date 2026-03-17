/**
 * Format a raw number as a readable currency / magnitude string.
 * Examples: 4200000 → "$4.2M"   |   15000 → "$15.0k"   |   840 → "$840"
 */
export function formatCurrency(value) {
  if (typeof value !== "number") return value;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000)     return `$${(value / 1_000).toFixed(1)}k`;
  return `$${value}`;
}

/**
 * Compact number without currency sign.
 * Examples: 1_500_000 → "1.5M"   |   3_200 → "3.2k"   |   420 → "420"
 */
export function formatCompact(value) {
  if (typeof value !== "number") return String(value ?? "");
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000)     return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

/**
 * Format a percentage (0–100 or 0–1 both accepted).
 */
export function formatPercent(value) {
  if (typeof value !== "number") return value;
  const v = value > 1 ? value : value * 100;
  return `${v.toFixed(1)}%`;
}
