const NUMBER_FORMATTER = new Intl.NumberFormat("en-US");

/**
 * Deterministic number formatting across SSR and browser locales to avoid hydration mismatches.
 */
export function formatNumber(value: number): string {
  return NUMBER_FORMATTER.format(value);
}

/**
 * Formats a percentage share cleanly without trailing .0 for whole numbers.
 */
export function formatSharePercent(percent: number): string {
  return Number.isInteger(percent) ? `${percent}%` : `${percent.toFixed(1)}%`;
}
