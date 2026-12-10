const NUMBER_FORMATTER = new Intl.NumberFormat("en-US");

/**
 * Deterministic number formatting across SSR and browser locales to avoid hydration mismatches.
 */
export function formatNumber(value: number): string {
  return NUMBER_FORMATTER.format(value);
}
