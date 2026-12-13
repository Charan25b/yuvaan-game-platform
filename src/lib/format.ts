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

/**
 * Formats team display names consistently without duplicating a "Team " prefix.
 */
export function formatTeamDisplayName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    return "Team Unassigned";
  }
  return trimmed.toLowerCase().startsWith("team ") ? trimmed : `Team ${trimmed}`;
}

/**
 * Formats a level badge label without repeating "LVL N — Level N".
 */
export function formatLevelTitleBadge(level: number, levelTitle: string): string {
  const trimmed = levelTitle.trim();
  if (!trimmed || trimmed.toLowerCase() === `level ${level}`) {
    return `Level ${level}`;
  }
  return `LVL ${level} — ${trimmed}`;
}

/**
 * Formats an inline level reference without repeating "Level N (Level N)".
 */
export function formatLevelContextTag(level: number, levelTitle: string): string {
  const trimmed = levelTitle.trim();
  if (!trimmed || trimmed.toLowerCase() === `level ${level}`) {
    return `Level ${level}`;
  }
  return `Level ${level} (${trimmed})`;
}
