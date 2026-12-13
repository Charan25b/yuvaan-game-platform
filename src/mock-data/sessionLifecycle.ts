import { formatNumber } from "@/lib/format";
import { ILLUSTRATIVE_GAMES } from "@/mock-data/fixtures/games.fixture";
import { PROVISIONAL_GAME_SCORING_CONFIG } from "@/mock-data/fixtures/scoring.fixture";
import {
  calculateAttemptScoring,
  classifyOfficialScoringOutcome,
  deriveLevelCapInfo,
  getGameScoringConfig,
} from "@/mock-data/scoringEngine";
import type {
  AbandonedGameAttemptRecord,
  CompletedGameAttemptRecord,
  ErrorGameAttemptRecord,
  GameAttemptRecord,
  GameAttemptStatus,
  GameRunMode,
  GameRunStatEntry,
  GameScoringConfig,
  LaunchedGameAttemptRecord,
  OfficialScoringOutcome,
  PlayerSessionSnapshot,
  RecentActivityItem,
  ScoringCalculationResult,
} from "@/types/platform";

const MAX_SAFE_INT_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MAX_RECENT_ACTIVITY_ITEMS = 6;

/**
 * Focused, serializable slice of session state owned by pure attempt lifecycle
 * transitions without duplicating UI/dev-tool provider concerns.
 */
export interface SessionLifecycleState {
  snapshot: PlayerSessionSnapshot;
  attempts: GameAttemptRecord[];
  gameStatsBySlug: Record<string, GameRunStatEntry>;
  recentActivity: RecentActivityItem[];
}

export interface LaunchAttemptInput {
  attemptId: string;
  gameSlug: string;
  runMode: GameRunMode;
  startedAt: string;
}

export interface CompleteAttemptInput {
  attemptId: string;
  rawScore: number;
  endedAt: string;
  activityId: string;
  gameTitle?: string;
}

export interface AbandonAttemptInput {
  attemptId: string;
  endedAt: string;
  abandonReason?: string;
}

export interface FailAttemptInput {
  attemptId: string;
  endedAt: string;
  errorMessage?: string;
}

export type LaunchRejectionReason =
  | "invalid-input"
  | "duplicate-attempt-id"
  | "unauthenticated"
  | "invalid-run-mode"
  | "unknown-game"
  | "insufficient-credits";

export type LaunchAttemptResult =
  | {
      ok: true;
      state: SessionLifecycleState;
      record: LaunchedGameAttemptRecord;
    }
  | {
      ok: false;
      reason: LaunchRejectionReason;
      message: string;
      state: SessionLifecycleState;
    };

export type SettlementRejectionReason =
  | "invalid-input"
  | "attempt-not-found"
  | "attempt-already-settled"
  | "unauthenticated"
  | "invalid-raw-score"
  | "scoring-error";

export type CompleteAttemptResult =
  | {
      ok: true;
      state: SessionLifecycleState;
      record: CompletedGameAttemptRecord;
      scoringResult: ScoringCalculationResult;
      officialOutcome: OfficialScoringOutcome;
    }
  | {
      ok: false;
      reason: SettlementRejectionReason;
      message: string;
      existingStatus?: GameAttemptStatus;
      state: SessionLifecycleState;
    };

export type AbandonAttemptResult =
  | {
      ok: true;
      state: SessionLifecycleState;
      record: AbandonedGameAttemptRecord;
    }
  | {
      ok: false;
      reason: Extract<
        SettlementRejectionReason,
        "invalid-input" | "attempt-not-found" | "attempt-already-settled"
      >;
      message: string;
      existingStatus?: GameAttemptStatus;
      state: SessionLifecycleState;
    };

export type FailAttemptResult =
  | {
      ok: true;
      state: SessionLifecycleState;
      record: ErrorGameAttemptRecord;
    }
  | {
      ok: false;
      reason: Extract<
        SettlementRejectionReason,
        "invalid-input" | "attempt-not-found" | "attempt-already-settled"
      >;
      message: string;
      existingStatus?: GameAttemptStatus;
      state: SessionLifecycleState;
    };

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

type LaunchedLookupResult =
  | {
      ok: true;
      attemptIndex: number;
      attempt: LaunchedGameAttemptRecord;
    }
  | {
      ok: false;
      reason: "attempt-not-found" | "attempt-already-settled";
      existingStatus?: GameAttemptStatus;
      message: string;
    };

function findLaunchedAttempt(
  state: SessionLifecycleState,
  attemptId: string,
  actionVerb: string,
): LaunchedLookupResult {
  const attemptIndex = state.attempts.findIndex(
    (entry) => entry.attemptId === attemptId,
  );
  if (attemptIndex < 0) {
    return {
      ok: false,
      reason: "attempt-not-found",
      message: `No attempt found for attemptId "${attemptId}".`,
    };
  }

  const targetAttempt = state.attempts[attemptIndex];
  if (targetAttempt.status !== "launched") {
    return {
      ok: false,
      reason: "attempt-already-settled",
      existingStatus: targetAttempt.status,
      message: `Attempt "${attemptId}" is already ${targetAttempt.status} and cannot ${actionVerb}.`,
    };
  }

  return {
    ok: true,
    attemptIndex,
    attempt: targetAttempt,
  };
}

function cloneScoringConfig(config: GameScoringConfig): GameScoringConfig {
  return {
    slug: config.slug,
    officialRate: {
      numerator: config.officialRate.numerator,
      denominator: config.officialRate.denominator,
    },
    redeemableRate: {
      numerator: config.redeemableRate.numerator,
      denominator: config.redeemableRate.denominator,
    },
  };
}

function resolveGameDisplayTitle(gameSlug: string, explicitTitle?: string): string {
  if (isNonEmptyString(explicitTitle)) {
    return explicitTitle.trim();
  }
  return ILLUSTRATIVE_GAMES.find((game) => game.slug === gameSlug)?.title ?? gameSlug;
}

function updateGameStatsOnCompletion(
  existingStats: Readonly<Record<string, GameRunStatEntry>>,
  gameSlug: string,
  rawScore: number,
  runMode: GameRunMode,
): Record<string, GameRunStatEntry> {
  const current = existingStats[gameSlug] ?? {
    personalBestScore: null,
    runsLogged: 0,
    creditedRuns: 0,
    decorativeRuns: 0,
  };

  if (runMode === "credited") {
    const nextBest =
      current.personalBestScore === null
        ? rawScore
        : Math.max(current.personalBestScore, rawScore);

    return {
      ...existingStats,
      [gameSlug]: {
        personalBestScore: nextBest,
        runsLogged: current.runsLogged + 1,
        creditedRuns: current.creditedRuns + 1,
        decorativeRuns: current.decorativeRuns,
      },
    };
  }

  return {
    ...existingStats,
    [gameSlug]: {
      personalBestScore: current.personalBestScore,
      runsLogged: current.runsLogged + 1,
      creditedRuns: current.creditedRuns,
      decorativeRuns: current.decorativeRuns + 1,
    },
  };
}

function buildCompletionActivityItem(
  activityId: string,
  gameTitle: string,
  runMode: GameRunMode,
  scoringResult: ScoringCalculationResult,
  officialOutcome: OfficialScoringOutcome,
): RecentActivityItem {
  if (runMode === "decorative") {
    return {
      id: activityId,
      category: "game",
      title: `${gameTitle} — Decorative Run`,
      detail: `Showcase score ${formatNumber(scoringResult.showcaseScore)} (balances unchanged).`,
      timeLabel: "Just now",
    };
  }

  const officialNote =
    officialOutcome === "qr-locked"
      ? "0 Official (Level 0 QR lock)"
      : officialOutcome === "cap-already-reached"
        ? "0 Official (cap reached)"
        : officialOutcome === "partially-clamped"
          ? `+${formatNumber(scoringResult.officialPointsAwarded)} Official (clamped to cap)`
          : `+${formatNumber(scoringResult.officialPointsAwarded)} Official`;

  return {
    id: activityId,
    category: "game",
    title: `${gameTitle} — Credited Run`,
    detail: `Raw ${formatNumber(scoringResult.rawScore)} · ${officialNote} · +${formatNumber(scoringResult.redeemablePointsAwarded)} Redeemable.`,
    timeLabel: "Just now",
  };
}

/**
 * Pure launch transition: enforces authentication for all play modes, checks and
 * consumes 1 credit on credited runs, captures the launch-time scoring config
 * snapshot, and appends a `launched` GameAttemptRecord.
 */
export function launchAttempt(
  state: SessionLifecycleState,
  input: LaunchAttemptInput,
  scoringConfigMap: Readonly<Record<string, GameScoringConfig>> = PROVISIONAL_GAME_SCORING_CONFIG,
): LaunchAttemptResult {
  if (!isNonEmptyString(input.attemptId) || !isNonEmptyString(input.startedAt)) {
    return {
      ok: false,
      reason: "invalid-input",
      message: "Attempt launch requires non-empty attemptId and startedAt.",
      state,
    };
  }

  if (state.attempts.some((entry) => entry.attemptId === input.attemptId)) {
    return {
      ok: false,
      reason: "duplicate-attempt-id",
      message: `Attempt ID "${input.attemptId}" already exists in session state.`,
      state,
    };
  }

  if (!state.snapshot.isAuthenticated || !state.snapshot.player) {
    return {
      ok: false,
      reason: "unauthenticated",
      message: "Sign in is required before starting any game attempt.",
      state,
    };
  }

  if (input.runMode !== "credited" && input.runMode !== "decorative") {
    return {
      ok: false,
      reason: "invalid-run-mode",
      message: `Unsupported game run mode "${String(input.runMode)}".`,
      state,
    };
  }

  let resolvedConfig: GameScoringConfig;
  try {
    resolvedConfig = getGameScoringConfig(input.gameSlug, scoringConfigMap);
  } catch (error) {
    return {
      ok: false,
      reason: "unknown-game",
      message:
        error instanceof Error
          ? error.message
          : `Unknown game slug "${String(input.gameSlug)}".`,
      state,
    };
  }

  if (
    input.runMode === "credited" &&
    (!Number.isSafeInteger(state.snapshot.availableCredits) ||
      state.snapshot.availableCredits < 1)
  ) {
    return {
      ok: false,
      reason: "insufficient-credits",
      message: "At least 1 Game Credit is required for a credited attempt.",
      state,
    };
  }

  const nextCredits =
    input.runMode === "credited"
      ? state.snapshot.availableCredits - 1
      : state.snapshot.availableCredits;

  const launchedRecord: LaunchedGameAttemptRecord = {
    attemptId: input.attemptId,
    gameSlug: resolvedConfig.slug,
    runMode: input.runMode,
    status: "launched",
    creditConsumed: input.runMode === "credited",
    scoringConfigSnapshot: cloneScoringConfig(resolvedConfig),
    rawScore: null,
    officialPointsAwarded: 0,
    redeemablePointsAwarded: 0,
    showcaseScore: 0,
    startedAt: input.startedAt,
    endedAt: null,
  };

  return {
    ok: true,
    record: launchedRecord,
    state: {
      ...state,
      snapshot: {
        ...state.snapshot,
        availableCredits: nextCredits,
      },
      attempts: [...state.attempts, launchedRecord],
    },
  };
}

/**
 * Pure completion transition: settles only an existing `launched` attempt once
 * using its stored launch-time `scoringConfigSnapshot` and current QR level /
 * Official balance, coherently updating balances, levelInfo, stats, and activity.
 */
export function completeLaunchedAttempt(
  state: SessionLifecycleState,
  input: CompleteAttemptInput,
): CompleteAttemptResult {
  if (
    !isNonEmptyString(input.attemptId) ||
    !isNonEmptyString(input.endedAt) ||
    !isNonEmptyString(input.activityId)
  ) {
    return {
      ok: false,
      reason: "invalid-input",
      message: "Attempt completion requires non-empty attemptId, endedAt, and activityId.",
      state,
    };
  }

  const lookup = findLaunchedAttempt(state, input.attemptId, "be completed again");
  if (!lookup.ok) {
    return {
      ok: false,
      reason: lookup.reason,
      ...(lookup.existingStatus ? { existingStatus: lookup.existingStatus } : {}),
      message: lookup.message,
      state,
    };
  }
  const { attemptIndex, attempt: targetAttempt } = lookup;

  if (!state.snapshot.isAuthenticated || !state.snapshot.player) {
    return {
      ok: false,
      reason: "unauthenticated",
      message: "Authenticated player session is required to settle an attempt.",
      state,
    };
  }

  let scoringResult: ScoringCalculationResult;
  try {
    scoringResult = calculateAttemptScoring(
      {
        gameSlug: targetAttempt.gameSlug,
        rawScore: input.rawScore,
        runMode: targetAttempt.runMode,
        unlockedLevel: state.snapshot.levelInfo.currentLevel,
        currentOfficialPoints: state.snapshot.balances.officialPoints,
      },
      {
        [targetAttempt.scoringConfigSnapshot.slug]:
          targetAttempt.scoringConfigSnapshot,
      },
    );
  } catch (error) {
    return {
      ok: false,
      reason: "invalid-raw-score",
      message:
        error instanceof Error ? error.message : "Invalid raw score for completion.",
      state,
    };
  }

  const currentRedeemable = state.snapshot.balances.redeemablePoints;
  if (!Number.isSafeInteger(currentRedeemable) || currentRedeemable < 0) {
    return {
      ok: false,
      reason: "scoring-error",
      message: "Existing Redeemable Game Points balance is invalid.",
      state,
    };
  }

  const updatedRedeemableBigInt =
    BigInt(currentRedeemable) + BigInt(scoringResult.redeemablePointsAwarded);
  if (updatedRedeemableBigInt > MAX_SAFE_INT_BIGINT) {
    return {
      ok: false,
      reason: "scoring-error",
      message: "Updated Redeemable Game Points exceed Number.MAX_SAFE_INTEGER.",
      state,
    };
  }
  const updatedRedeemablePoints = Number(updatedRedeemableBigInt);

  const nextLevelInfo = deriveLevelCapInfo(
    state.snapshot.levelInfo.currentLevel,
    scoringResult.updatedOfficialPoints,
  );
  const officialOutcome = classifyOfficialScoringOutcome(scoringResult);

  const completedRecord: CompletedGameAttemptRecord = {
    ...targetAttempt,
    status: "completed",
    rawScore: scoringResult.rawScore,
    officialPointsAwarded: scoringResult.officialPointsAwarded,
    redeemablePointsAwarded: scoringResult.redeemablePointsAwarded,
    showcaseScore: scoringResult.showcaseScore,
    endedAt: input.endedAt,
    scoringResult,
  };

  const nextAttempts = state.attempts.map((entry, idx) =>
    idx === attemptIndex ? completedRecord : entry,
  );

  const nextGameStats = updateGameStatsOnCompletion(
    state.gameStatsBySlug,
    targetAttempt.gameSlug,
    scoringResult.rawScore,
    targetAttempt.runMode,
  );

  const resolvedTitle = resolveGameDisplayTitle(
    targetAttempt.gameSlug,
    input.gameTitle,
  );
  const nextActivityItem = buildCompletionActivityItem(
    input.activityId,
    resolvedTitle,
    targetAttempt.runMode,
    scoringResult,
    officialOutcome,
  );
  const nextRecentActivity = [
    nextActivityItem,
    ...state.recentActivity.slice(0, MAX_RECENT_ACTIVITY_ITEMS - 1),
  ];

  return {
    ok: true,
    record: completedRecord,
    scoringResult,
    officialOutcome,
    state: {
      ...state,
      snapshot: {
        ...state.snapshot,
        balances: {
          officialPoints: scoringResult.updatedOfficialPoints,
          redeemablePoints: updatedRedeemablePoints,
        },
        levelInfo: nextLevelInfo,
      },
      attempts: nextAttempts,
      gameStatsBySlug: nextGameStats,
      recentActivity: nextRecentActivity,
    },
  };
}

/**
 * Pure abandonment transition: terminates only an active `launched` attempt with
 * zero awards, null raw score, no credit refund, and unchanged stats/activity.
 */
export function abandonLaunchedAttempt(
  state: SessionLifecycleState,
  input: AbandonAttemptInput,
): AbandonAttemptResult {
  if (!isNonEmptyString(input.attemptId) || !isNonEmptyString(input.endedAt)) {
    return {
      ok: false,
      reason: "invalid-input",
      message: "Abandoning an attempt requires non-empty attemptId and endedAt.",
      state,
    };
  }

  const lookup = findLaunchedAttempt(state, input.attemptId, "be abandoned");
  if (!lookup.ok) {
    return {
      ok: false,
      reason: lookup.reason,
      ...(lookup.existingStatus ? { existingStatus: lookup.existingStatus } : {}),
      message: lookup.message,
      state,
    };
  }
  const { attemptIndex, attempt: targetAttempt } = lookup;

  const cleanedAbandonReason = isNonEmptyString(input.abandonReason)
    ? input.abandonReason.trim()
    : undefined;

  const abandonedRecord: AbandonedGameAttemptRecord = {
    ...targetAttempt,
    status: "abandoned",
    rawScore: null,
    officialPointsAwarded: 0,
    redeemablePointsAwarded: 0,
    showcaseScore: 0,
    endedAt: input.endedAt,
    ...(cleanedAbandonReason ? { abandonReason: cleanedAbandonReason } : {}),
  };

  const nextAttempts = state.attempts.map((entry, idx) =>
    idx === attemptIndex ? abandonedRecord : entry,
  );

  return {
    ok: true,
    record: abandonedRecord,
    state: {
      ...state,
      attempts: nextAttempts,
    },
  };
}

/**
 * Pure error termination transition: terminates only an active `launched` attempt
 * with zero awards, null raw score, optional errorMessage, no credit refund, and
 * unchanged stats/activity.
 */
export function failLaunchedAttempt(
  state: SessionLifecycleState,
  input: FailAttemptInput,
): FailAttemptResult {
  if (!isNonEmptyString(input.attemptId) || !isNonEmptyString(input.endedAt)) {
    return {
      ok: false,
      reason: "invalid-input",
      message: "Failing an attempt requires non-empty attemptId and endedAt.",
      state,
    };
  }

  const lookup = findLaunchedAttempt(state, input.attemptId, "be failed");
  if (!lookup.ok) {
    return {
      ok: false,
      reason: lookup.reason,
      ...(lookup.existingStatus ? { existingStatus: lookup.existingStatus } : {}),
      message: lookup.message,
      state,
    };
  }
  const { attemptIndex, attempt: targetAttempt } = lookup;

  const cleanedErrorMessage = isNonEmptyString(input.errorMessage)
    ? input.errorMessage.trim()
    : undefined;

  const errorRecord: ErrorGameAttemptRecord = {
    ...targetAttempt,
    status: "error",
    rawScore: null,
    officialPointsAwarded: 0,
    redeemablePointsAwarded: 0,
    showcaseScore: 0,
    endedAt: input.endedAt,
    ...(cleanedErrorMessage ? { errorMessage: cleanedErrorMessage } : {}),
  };

  const nextAttempts = state.attempts.map((entry, idx) =>
    idx === attemptIndex ? errorRecord : entry,
  );

  return {
    ok: true,
    record: errorRecord,
    state: {
      ...state,
      attempts: nextAttempts,
    },
  };
}
