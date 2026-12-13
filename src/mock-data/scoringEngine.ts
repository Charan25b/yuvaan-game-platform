import {
  getIllustrativeLevelTier,
  ILLUSTRATIVE_LEVEL_TIERS,
} from "@/mock-data/fixtures/levels.fixture";
import { PROVISIONAL_GAME_SCORING_CONFIG } from "@/mock-data/fixtures/scoring.fixture";
import type {
  GameRunMode,
  GameScoringConfig,
  GlobalLevel,
  LevelCapInfo,
  OfficialScoringOutcome,
  ScoreConversionRate,
  ScoringCalculationInput,
  ScoringCalculationResult,
} from "@/types/platform";

const MAX_SAFE_INT_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * Ensures numeric scoring values are finite, non-negative safe integers.
 * Never coerces or silently zeroes invalid values.
 */
function assertNonNegativeSafeInteger(value: number, fieldName: string): number {
  if (typeof value !== "number") {
    throw new TypeError(`${fieldName} must be a number.`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fieldName} must be finite (received ${String(value)}).`);
  }
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(
      `${fieldName} must be a safe integer (received ${String(value)}).`,
    );
  }
  if (value < 0) {
    throw new RangeError(
      `${fieldName} cannot be negative (received ${String(value)}).`,
    );
  }
  return value;
}

/**
 * Validates that an unlocked level matches one of the configured 0..6 tiers.
 */
function assertValidGlobalLevel(level: GlobalLevel): GlobalLevel {
  if (
    typeof level !== "number" ||
    !Number.isSafeInteger(level) ||
    !ILLUSTRATIVE_LEVEL_TIERS.some((tier) => tier.level === level)
  ) {
    throw new RangeError(`Invalid QR level: ${String(level)}.`);
  }
  return level;
}

/**
 * Validates that run mode is one of the allowed game attempt modes.
 */
function assertValidRunMode(runMode: GameRunMode): GameRunMode {
  if (runMode !== "credited" && runMode !== "decorative") {
    throw new RangeError(`Invalid game run mode: ${String(runMode)}.`);
  }
  return runMode;
}

/**
 * Validates an integer score conversion rate (non-negative numerator, positive denominator).
 */
export function assertValidConversionRate(
  rate: ScoreConversionRate,
  label = "conversionRate",
): ScoreConversionRate {
  if (!rate || typeof rate !== "object") {
    throw new TypeError(`${label} must be an object with numerator and denominator.`);
  }
  const numerator = assertNonNegativeSafeInteger(rate.numerator, `${label}.numerator`);
  const denominator = assertNonNegativeSafeInteger(
    rate.denominator,
    `${label}.denominator`,
  );
  if (denominator <= 0) {
    throw new RangeError(`${label}.denominator must be greater than 0.`);
  }
  return { numerator, denominator };
}

/**
 * Resolves and validates the per-game scoring configuration from the supplied config table.
 */
export function getGameScoringConfig(
  gameSlug: string,
  configMap: Readonly<Record<string, GameScoringConfig>> = PROVISIONAL_GAME_SCORING_CONFIG,
): GameScoringConfig {
  if (typeof gameSlug !== "string" || gameSlug.length === 0) {
    throw new TypeError("gameSlug must be a non-empty string.");
  }
  if (!configMap || typeof configMap !== "object") {
    throw new TypeError("Scoring config map must be an object.");
  }
  if (!Object.prototype.hasOwnProperty.call(configMap, gameSlug)) {
    throw new RangeError(`Unknown game slug for scoring: "${gameSlug}".`);
  }

  const config = configMap[gameSlug];
  if (!config || typeof config !== "object" || config.slug !== gameSlug) {
    throw new Error(`Invalid scoring configuration entry for "${gameSlug}".`);
  }

  return {
    slug: config.slug,
    officialRate: assertValidConversionRate(
      config.officialRate,
      `${gameSlug}.officialRate`,
    ),
    redeemableRate: assertValidConversionRate(
      config.redeemableRate,
      `${gameSlug}.redeemableRate`,
    ),
  };
}

/**
 * Converts a raw score using exact BigInt integer division with floor rounding.
 * Prevents intermediate product overflow on large safe-integer raw scores.
 */
export function calculateConvertedPoints(
  rawScore: number,
  rate: ScoreConversionRate,
  label = "conversionRate",
): number {
  const validRawScore = assertNonNegativeSafeInteger(rawScore, "rawScore");
  const validRate = assertValidConversionRate(rate, label);

  const product = BigInt(validRawScore) * BigInt(validRate.numerator);
  const converted = product / BigInt(validRate.denominator);

  if (converted > MAX_SAFE_INT_BIGINT) {
    throw new RangeError(
      `Converted points exceed Number.MAX_SAFE_INTEGER for ${label}.`,
    );
  }

  return Number(converted);
}

/**
 * Evaluates whether the player has saturated an unlocked capped tier (Levels 1-5).
 * Level 0 is locked rather than cap-saturated (`isCapReached: false`); Level 6 is uncapped.
 */
function isLevelCapReached(
  unlockedLevel: GlobalLevel,
  officialCap: number | null,
  officialPoints: number,
): boolean {
  if (unlockedLevel === 0 || officialCap === null) {
    return false;
  }
  return officialPoints >= officialCap;
}

/**
 * Derives LevelCapInfo from the single authoritative ILLUSTRATIVE_LEVEL_TIERS table.
 */
export function deriveLevelCapInfo(
  unlockedLevel: GlobalLevel,
  officialPoints: number,
): LevelCapInfo {
  const validLevel = assertValidGlobalLevel(unlockedLevel);
  const validOfficialPoints = assertNonNegativeSafeInteger(
    officialPoints,
    "officialPoints",
  );
  const tier = getIllustrativeLevelTier(validLevel);
  const officialCap = tier.illustrativeCap;
  const remainingCapRoom =
    officialCap === null ? null : Math.max(0, officialCap - validOfficialPoints);

  return {
    currentLevel: validLevel,
    levelTitle: tier.title,
    officialScoreCap: officialCap,
    remainingCapRoom,
    isCapReached: isLevelCapReached(validLevel, officialCap, validOfficialPoints),
    isOfficialScoringUnlocked: validLevel > 0,
  };
}

/**
 * Pure, deterministic scoring engine for Yuvaan gameplay attempts.
 *
 * Rules enforced:
 * - Credited attempts award Official Competition Points (subject to Level 1+ unlock
 *   and cumulative level cap clamping, uncapped at Level 6) and Redeemable Game Points
 *   (independent of QR level and Official cap).
 * - Decorative attempts earn 0 Official Points and 0 Redeemable Points, recording
 *   Showcase Score strictly equal to rawScore.
 */
export function calculateAttemptScoring(
  input: ScoringCalculationInput,
  configMap: Readonly<Record<string, GameScoringConfig>> = PROVISIONAL_GAME_SCORING_CONFIG,
): ScoringCalculationResult {
  if (!input || typeof input !== "object") {
    throw new TypeError("Scoring calculation input must be an object.");
  }

  const gameConfig = getGameScoringConfig(input.gameSlug, configMap);
  const runMode = assertValidRunMode(input.runMode);
  const rawScore = assertNonNegativeSafeInteger(input.rawScore, "rawScore");
  const unlockedLevel = assertValidGlobalLevel(input.unlockedLevel);
  const currentOfficialPoints = assertNonNegativeSafeInteger(
    input.currentOfficialPoints,
    "currentOfficialPoints",
  );

  const tier = getIllustrativeLevelTier(unlockedLevel);
  const officialCap = tier.illustrativeCap;
  const remainingCapRoomBefore =
    officialCap === null ? null : Math.max(0, officialCap - currentOfficialPoints);

  if (runMode === "decorative") {
    return {
      gameSlug: gameConfig.slug,
      runMode,
      rawScore,
      unlockedLevel,
      officialCap,
      officialCalculatedPoints: 0,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: rawScore,
      previousOfficialPoints: currentOfficialPoints,
      updatedOfficialPoints: currentOfficialPoints,
      remainingCapRoomBefore,
      remainingCapRoomAfter: remainingCapRoomBefore,
      isCapReached: isLevelCapReached(unlockedLevel, officialCap, currentOfficialPoints),
      wasClampedByCap: false,
    };
  }

  const officialCalculatedPoints = calculateConvertedPoints(
    rawScore,
    gameConfig.officialRate,
    `${gameConfig.slug}.officialRate`,
  );
  const redeemablePointsAwarded = calculateConvertedPoints(
    rawScore,
    gameConfig.redeemableRate,
    `${gameConfig.slug}.redeemableRate`,
  );

  let officialPointsAwarded: number;
  if (unlockedLevel === 0 || officialCap === 0) {
    officialPointsAwarded = 0;
  } else if (remainingCapRoomBefore === null) {
    officialPointsAwarded = officialCalculatedPoints;
  } else {
    officialPointsAwarded = Math.min(officialCalculatedPoints, remainingCapRoomBefore);
  }

  const updatedOfficialBigInt =
    BigInt(currentOfficialPoints) + BigInt(officialPointsAwarded);
  if (updatedOfficialBigInt > MAX_SAFE_INT_BIGINT) {
    throw new RangeError(
      "Updated Official Competition Points exceed Number.MAX_SAFE_INTEGER.",
    );
  }
  const updatedOfficialPoints = Number(updatedOfficialBigInt);

  const remainingCapRoomAfter =
    remainingCapRoomBefore === null
      ? null
      : Math.max(0, remainingCapRoomBefore - officialPointsAwarded);

  return {
    gameSlug: gameConfig.slug,
    runMode,
    rawScore,
    unlockedLevel,
    officialCap,
    officialCalculatedPoints,
    officialPointsAwarded,
    redeemablePointsAwarded,
    showcaseScore: 0,
    previousOfficialPoints: currentOfficialPoints,
    updatedOfficialPoints,
    remainingCapRoomBefore,
    remainingCapRoomAfter,
    isCapReached: isLevelCapReached(unlockedLevel, officialCap, updatedOfficialPoints),
    // Arithmetic truncation flag: true whenever awarded < calculated (including Level 0's 0-cap ceiling).
    wasClampedByCap: officialPointsAwarded < officialCalculatedPoints,
  };
}

/**
 * Classifies the Official Competition Points outcome of a scored attempt without
 * conflating Level 0 QR ineligibility, cap saturation, partial clamping, or normal awards.
 */
export function classifyOfficialScoringOutcome(
  result: ScoringCalculationResult,
): OfficialScoringOutcome {
  if (!result || typeof result !== "object") {
    throw new TypeError("ScoringCalculationResult must be an object.");
  }

  const runMode = assertValidRunMode(result.runMode);
  const unlockedLevel = assertValidGlobalLevel(result.unlockedLevel);
  const officialCalculatedPoints = assertNonNegativeSafeInteger(
    result.officialCalculatedPoints,
    "officialCalculatedPoints",
  );
  const officialPointsAwarded = assertNonNegativeSafeInteger(
    result.officialPointsAwarded,
    "officialPointsAwarded",
  );

  if (runMode === "decorative") {
    return "decorative";
  }

  if (unlockedLevel === 0) {
    return "qr-locked";
  }

  if (result.remainingCapRoomBefore === 0) {
    return "cap-already-reached";
  }

  if (
    officialPointsAwarded > 0 &&
    officialPointsAwarded < officialCalculatedPoints
  ) {
    return "partially-clamped";
  }

  return "awarded-normal";
}
