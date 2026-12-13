import type { GameScoringConfig } from "@/types/platform";

/**
 * Provisional per-game scoring conversion ratios (1:1 defaults).
 *
 * Uses integer `numerator` and `denominator` pairs so scoring remains
 * deterministic without floating-point drift. Final Yuvaan 2027 balancing
 * may adjust individual ratios without changing the scoring engine contract.
 */
export const PROVISIONAL_GAME_SCORING_CONFIG: Readonly<
  Record<string, Readonly<GameScoringConfig>>
> = Object.freeze({
  "tower-stack": Object.freeze({
    slug: "tower-stack",
    officialRate: Object.freeze({ numerator: 1, denominator: 1 }),
    redeemableRate: Object.freeze({ numerator: 1, denominator: 1 }),
  }),
  "quick-tap": Object.freeze({
    slug: "quick-tap",
    officialRate: Object.freeze({ numerator: 1, denominator: 1 }),
    redeemableRate: Object.freeze({ numerator: 1, denominator: 1 }),
  }),
  "sky-dash": Object.freeze({
    slug: "sky-dash",
    officialRate: Object.freeze({ numerator: 1, denominator: 1 }),
    redeemableRate: Object.freeze({ numerator: 1, denominator: 1 }),
  }),
});
