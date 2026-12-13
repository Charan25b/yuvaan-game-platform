import { formatNumber } from "@/lib/format";
import { getIllustrativeLevelTier } from "@/mock-data/fixtures/levels.fixture";
import { deriveLevelCapInfo } from "@/mock-data/scoringEngine";
import {
  abandonLaunchedAttempt,
  completeLaunchedAttempt,
  failLaunchedAttempt,
  launchAttempt,
  type AbandonAttemptResult,
  type CompleteAttemptResult,
  type FailAttemptResult,
  type LaunchRejectionReason,
  type SessionLifecycleState,
  type SettlementRejectionReason,
} from "@/mock-data/sessionLifecycle";
import { UNAUTHENTICATED_SESSION_SNAPSHOT } from "@/mock-data/sessionDefaults";
import type {
  AbandonedGameAttemptRecord,
  ActivityNotification,
  CompletedGameAttemptRecord,
  ErrorGameAttemptRecord,
  GameAttemptRecord,
  GameAttemptStatus,
  GameRunMode,
  GameRunStatEntry,
  GameScoringConfig,
  GlobalLevel,
  LaunchedGameAttemptRecord,
  OfficialScoringOutcome,
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  RecentActivityItem,
  ScoringCalculationResult,
  StorePurchaseResult,
  StoreRewardItem,
} from "@/types/platform";

const MAX_RECENT_ACTIVITY_ITEMS = 6;

export type CoordinatorLaunchOutcome =
  | {
      ok: true;
      attemptId: string;
      record: LaunchedGameAttemptRecord;
      snapshot: PlayerSessionSnapshot;
    }
  | {
      ok: false;
      reason:
        | LaunchRejectionReason
        | "launch-in-progress"
        | "stale-session"
        | "launch-authorization-failed";
      message: string;
    };

export type CoordinatorCompleteOutcome =
  | {
      ok: true;
      record: CompletedGameAttemptRecord;
      scoringResult: ScoringCalculationResult;
      officialOutcome: OfficialScoringOutcome;
      snapshot: PlayerSessionSnapshot;
    }
  | {
      ok: false;
      reason: SettlementRejectionReason;
      message: string;
      existingStatus?: GameAttemptStatus;
    };

export type CoordinatorAbandonOutcome =
  | {
      ok: true;
      record: AbandonedGameAttemptRecord;
      snapshot: PlayerSessionSnapshot;
    }
  | {
      ok: false;
      reason: Extract<
        SettlementRejectionReason,
        "invalid-input" | "attempt-not-found" | "attempt-already-settled"
      >;
      message: string;
      existingStatus?: GameAttemptStatus;
    };

export type CoordinatorFailOutcome =
  | {
      ok: true;
      record: ErrorGameAttemptRecord;
      snapshot: PlayerSessionSnapshot;
    }
  | {
      ok: false;
      reason: Extract<
        SettlementRejectionReason,
        "invalid-input" | "attempt-not-found" | "attempt-already-settled"
      >;
      message: string;
      existingStatus?: GameAttemptStatus;
    };

export interface SessionCoordinatorClockTick {
  nowMs: number;
  iso: string;
}

export interface SessionCoordinatorDeps {
  authorizeLaunch: (
    mode: GameRunMode,
    snapshot: PlayerSessionSnapshot,
  ) => Promise<{ grantedMode: GameRunMode }>;
  processStoreRedemption: (
    reward: StoreRewardItem,
    snapshot: PlayerSessionSnapshot,
    method: "redeemable-points" | "real-money-placeholder",
  ) => Promise<StorePurchaseResult>;
  onCommitLifecycleState?: (nextState: SessionLifecycleState) => void;
  onUserInteraction?: () => void;
  scoringConfigMap?: Readonly<Record<string, GameScoringConfig>>;
  now?: () => SessionCoordinatorClockTick;
}

export interface SessionResetPayload {
  snapshot: PlayerSessionSnapshot;
  attempts?: GameAttemptRecord[];
  gameStatsBySlug?: Record<string, GameRunStatEntry>;
  recentActivity?: RecentActivityItem[];
  markUserInteracted?: boolean;
}

export interface LevelUnlockCoordinatorOutcome {
  applied: boolean;
  notification?: ActivityNotification;
}

export interface StoreRedemptionCoordinatorOutcome {
  result: StorePurchaseResult;
  newInventoryItem?: OwnerInventoryItem;
  notification?: ActivityNotification;
}

export function createInitialLifecycleState(
  snapshot: PlayerSessionSnapshot = UNAUTHENTICATED_SESSION_SNAPSHOT,
): SessionLifecycleState {
  return {
    snapshot,
    attempts: [],
    gameStatsBySlug: {},
    recentActivity: [],
  };
}

function defaultNow(): SessionCoordinatorClockTick {
  const nowMs = Date.now();
  return {
    nowMs,
    iso: new Date(nowMs).toISOString(),
  };
}

/**
 * Coordinates authoritative gameplay lifecycle transitions, session-epoch isolation,
 * concurrent launch/Store locks, QR unlocks, and legacy credit/run compatibility
 * without storing duplicate copies of player balances or attempt history.
 */
export function createSessionCoordinator(deps: SessionCoordinatorDeps) {
  let state: SessionLifecycleState = createInitialLifecycleState();
  let sessionEpoch = 0;
  let idCounter = 0;
  let launchLocked = false;
  let launchLockToken = 0;
  let storeLocked = false;
  let storeLockToken = 0;

  const settledAttemptIds = new Set<string>();
  const compatConsumedAttemptKeys = new Set<string>();
  const getTime = deps.now ?? defaultNow;

  const nextSeq = () => {
    idCounter += 1;
    return idCounter;
  };

  const commit = (nextState: SessionLifecycleState) => {
    state = nextState;
    deps.onCommitLifecycleState?.(nextState);
  };

  const getState = (): SessionLifecycleState => state;
  const getEpoch = (): number => sessionEpoch;

  const resetSession = (payload: SessionResetPayload): number => {
    if (payload.markUserInteracted !== false) {
      deps.onUserInteraction?.();
    }
    sessionEpoch += 1;
    launchLocked = false;
    launchLockToken += 1;
    storeLocked = false;
    storeLockToken += 1;
    settledAttemptIds.clear();
    compatConsumedAttemptKeys.clear();

    const nextAttempts = payload.attempts ? [...payload.attempts] : [];
    for (const entry of nextAttempts) {
      if (entry.status !== "launched") {
        settledAttemptIds.add(entry.attemptId);
      }
    }

    commit({
      snapshot: payload.snapshot,
      attempts: nextAttempts,
      gameStatsBySlug: { ...(payload.gameStatsBySlug ?? {}) },
      recentActivity: [...(payload.recentActivity ?? [])],
    });
    return sessionEpoch;
  };

  const advanceEpoch = (): number => {
    sessionEpoch += 1;
    launchLocked = false;
    launchLockToken += 1;
    storeLocked = false;
    storeLockToken += 1;
    settledAttemptIds.clear();
    compatConsumedAttemptKeys.clear();
    return sessionEpoch;
  };

  const launchGameAttempt = async (
    gameSlug: string,
    runMode: GameRunMode,
  ): Promise<CoordinatorLaunchOutcome> => {
    deps.onUserInteraction?.();

    if (launchLocked) {
      return {
        ok: false,
        reason: "launch-in-progress",
        message: "Another attempt launch is already in progress.",
      };
    }

    launchLocked = true;
    const myLockToken = ++launchLockToken;
    const requestEpoch = sessionEpoch;

    try {
      const { nowMs, iso } = getTime();
      const attemptId = `att-${gameSlug}-${nextSeq()}-${nowMs}`;

      // Pre-validate launch eligibility & credits synchronously before hitting async auth.
      const preflight = launchAttempt(
        state,
        {
          attemptId,
          gameSlug,
          runMode,
          startedAt: iso,
        },
        deps.scoringConfigMap,
      );

      if (!preflight.ok) {
        return {
          ok: false,
          reason: preflight.reason,
          message: preflight.message,
        };
      }

      try {
        await deps.authorizeLaunch(runMode, state.snapshot);
      } catch (error) {
        return {
          ok: false,
          reason: "launch-authorization-failed",
          message:
            error instanceof Error
              ? error.message
              : "Unable to authorize gameplay attempt.",
        };
      }

      if (sessionEpoch !== requestEpoch) {
        return {
          ok: false,
          reason: "stale-session",
          message: "Active session changed before attempt launch completed.",
        };
      }

      const commitTime = getTime();
      const committed = launchAttempt(
        state,
        {
          attemptId,
          gameSlug,
          runMode,
          startedAt: commitTime.iso,
        },
        deps.scoringConfigMap,
      );

      if (!committed.ok) {
        return {
          ok: false,
          reason: committed.reason,
          message: committed.message,
        };
      }

      commit(committed.state);
      return {
        ok: true,
        attemptId: committed.record.attemptId,
        record: committed.record,
        snapshot: committed.state.snapshot,
      };
    } finally {
      if (launchLockToken === myLockToken) {
        launchLocked = false;
      }
    }
  };

  const completeGameAttempt = (
    attemptId: string,
    rawScore: number,
    gameTitle?: string,
  ): CoordinatorCompleteOutcome => {
    if (settledAttemptIds.has(attemptId)) {
      const existing = state.attempts.find((entry) => entry.attemptId === attemptId);
      return {
        ok: false,
        reason: "attempt-already-settled",
        existingStatus: existing?.status,
        message: `Attempt "${attemptId}" has already settled and cannot be completed again.`,
      };
    }

    const { nowMs, iso } = getTime();
    const activityId = `act-run-${nextSeq()}-${nowMs}`;
    const result: CompleteAttemptResult = completeLaunchedAttempt(state, {
      attemptId,
      rawScore,
      endedAt: iso,
      activityId,
      gameTitle,
    });

    if (!result.ok) {
      return {
        ok: false,
        reason: result.reason,
        ...(result.existingStatus ? { existingStatus: result.existingStatus } : {}),
        message: result.message,
      };
    }

    settledAttemptIds.add(attemptId);
    commit(result.state);
    return {
      ok: true,
      record: result.record,
      scoringResult: result.scoringResult,
      officialOutcome: result.officialOutcome,
      snapshot: result.state.snapshot,
    };
  };

  const abandonGameAttempt = (
    attemptId: string,
  ): CoordinatorAbandonOutcome => {
    if (settledAttemptIds.has(attemptId)) {
      const existing = state.attempts.find((entry) => entry.attemptId === attemptId);
      return {
        ok: false,
        reason: "attempt-already-settled",
        existingStatus: existing?.status,
        message: `Attempt "${attemptId}" has already settled and cannot be abandoned.`,
      };
    }

    const { iso } = getTime();
    const result: AbandonAttemptResult = abandonLaunchedAttempt(state, {
      attemptId,
      endedAt: iso,
    });

    if (!result.ok) {
      return {
        ok: false,
        reason: result.reason,
        ...(result.existingStatus ? { existingStatus: result.existingStatus } : {}),
        message: result.message,
      };
    }

    settledAttemptIds.add(attemptId);
    commit(result.state);
    return {
      ok: true,
      record: result.record,
      snapshot: result.state.snapshot,
    };
  };

  const failGameAttempt = (
    attemptId: string,
    errorMessage?: string,
  ): CoordinatorFailOutcome => {
    if (settledAttemptIds.has(attemptId)) {
      const existing = state.attempts.find((entry) => entry.attemptId === attemptId);
      return {
        ok: false,
        reason: "attempt-already-settled",
        existingStatus: existing?.status,
        message: `Attempt "${attemptId}" has already settled and cannot be failed.`,
      };
    }

    const { iso } = getTime();
    const result: FailAttemptResult = failLaunchedAttempt(state, {
      attemptId,
      endedAt: iso,
      errorMessage,
    });

    if (!result.ok) {
      return {
        ok: false,
        reason: result.reason,
        ...(result.existingStatus ? { existingStatus: result.existingStatus } : {}),
        message: result.message,
      };
    }

    settledAttemptIds.add(attemptId);
    commit(result.state);
    return {
      ok: true,
      record: result.record,
      snapshot: result.state.snapshot,
    };
  };

  const applyLevelUnlock = (
    targetLevel: GlobalLevel,
  ): LevelUnlockCoordinatorOutcome => {
    const currentSnapshot = state.snapshot;
    const { currentLevel, isCapReached } = currentSnapshot.levelInfo;
    if (!currentSnapshot.isAuthenticated) {
      return { applied: false };
    }
    if (targetLevel !== currentLevel + 1) {
      return { applied: false };
    }
    if (currentLevel > 0 && !isCapReached) {
      return { applied: false };
    }

    const { nowMs } = getTime();
    const seq = nextSeq();
    const nextTier = getIllustrativeLevelTier(targetLevel);
    const nextLevelInfo = deriveLevelCapInfo(
      targetLevel,
      currentSnapshot.balances.officialPoints,
    );
    const nextCap = nextLevelInfo.officialScoreCap;
    const nextRemaining = nextLevelInfo.remainingCapRoom;

    const activityItem: RecentActivityItem = {
      id: `act-lvl-unlock-${targetLevel}-${seq}-${nowMs}`,
      category: "qr",
      title: `Level ${targetLevel} Unlocked (Level ${targetLevel - 1} QR)`,
      detail:
        nextCap === null
          ? `${nextTier.title} tier activated (Uncapped Official Competition Points).`
          : `${nextTier.title} tier activated (Illustrative cap: ${formatNumber(nextCap)}).`,
      timeLabel: "Just now",
    };

    const notification: ActivityNotification = {
      id: `notif-lvl-unlock-${targetLevel}-${seq}-${nowMs}`,
      title: `Level ${targetLevel} Unlocked`,
      detail:
        nextCap === null
          ? `${nextTier.title} unlocked — Official Competition Points are now uncapped.`
          : `${nextTier.title} unlocked — illustrative Official cap updated to ${formatNumber(nextCap)} (${formatNumber(nextRemaining ?? 0)} room).`,
      timeLabel: "Just now",
      tone: "official",
    };

    commit({
      ...state,
      snapshot: {
        ...currentSnapshot,
        levelInfo: nextLevelInfo,
      },
      recentActivity: [
        activityItem,
        ...state.recentActivity.slice(0, MAX_RECENT_ACTIVITY_ITEMS - 1),
      ],
    });

    return { applied: true, notification };
  };

  const redeemStoreReward = async (
    reward: StoreRewardItem,
    method: "redeemable-points" | "real-money-placeholder",
  ): Promise<StoreRedemptionCoordinatorOutcome> => {
    if (storeLocked) {
      return {
        result: {
          status: "error",
          message: "Another store action is already in progress.",
        },
      };
    }

    storeLocked = true;
    const myStoreToken = ++storeLockToken;
    const requestEpoch = sessionEpoch;

    try {
      const serviceResult = await deps.processStoreRedemption(
        reward,
        state.snapshot,
        method,
      );

      if (sessionEpoch !== requestEpoch) {
        return {
          result: {
            status: "error",
            message: "Session changed before store redemption completed.",
          },
        };
      }

      if (serviceResult.status !== "success" || !serviceResult.newInventoryItem) {
        return { result: serviceResult };
      }

      const liveSnapshot = state.snapshot;
      if (!liveSnapshot.isAuthenticated || !liveSnapshot.player) {
        return {
          result: {
            status: "unauthenticated",
            message:
              "Sign in with a student account first to redeem rewards or initiate a placeholder order.",
          },
        };
      }

      let nextRedeemable = liveSnapshot.balances.redeemablePoints;
      if (method === "redeemable-points") {
        if (reward.redeemableCost === null) {
          return {
            result: {
              status: "error",
              message: "This item does not have a Redeemable Game Points cost.",
            },
          };
        }
        if (liveSnapshot.balances.redeemablePoints < reward.redeemableCost) {
          const shortfall =
            reward.redeemableCost - liveSnapshot.balances.redeemablePoints;
          return {
            result: {
              status: "insufficient-balance",
              message: `Insufficient Redeemable Game Points — you need ${formatNumber(shortfall)} more Redeemable Game Points (Official Points cannot be spent).`,
            },
          };
        }
        nextRedeemable = liveSnapshot.balances.redeemablePoints - reward.redeemableCost;
      }

      const { nowMs } = getTime();
      const seq = nextSeq();

      const activityItem: RecentActivityItem = {
        id: `act-store-${seq}-${nowMs}`,
        category: "store",
        title: `${reward.title} Acquired`,
        detail:
          method === "redeemable-points" && reward.redeemableCost !== null
            ? `Spent ${formatNumber(reward.redeemableCost)} Redeemable Game Points.`
            : "Initiated illustrative cash checkout placeholder (no payment processed).",
        timeLabel: "Just now",
      };

      const notification: ActivityNotification = {
        id: `notif-store-${seq}-${nowMs}`,
        title:
          method === "redeemable-points"
            ? "Reward Redeemed (Mock)"
            : "Placeholder Cash Order Logged",
        detail: `${reward.title} added to your Profile Inventory.`,
        timeLabel: "Just now",
        tone: method === "redeemable-points" ? "redeemable" : "info",
      };

      commit({
        ...state,
        snapshot: {
          ...liveSnapshot,
          balances: {
            ...liveSnapshot.balances,
            redeemablePoints: nextRedeemable,
          },
        },
        recentActivity: [
          activityItem,
          ...state.recentActivity.slice(0, MAX_RECENT_ACTIVITY_ITEMS - 1),
        ],
      });

      return {
        result: {
          ...serviceResult,
          updatedRedeemablePoints: nextRedeemable,
        },
        newInventoryItem: serviceResult.newInventoryItem,
        notification,
      };
    } finally {
      if (storeLockToken === myStoreToken) {
        storeLocked = false;
      }
    }
  };

  /**
   * Temporary compatibility wrapper preserving un-migrated GameplayShell launch calls
   * on the exact same authoritative lifecycle snapshot until Phase 3.17.2D.
   */
  const consumeCreditCompat = async (attemptKey: string): Promise<boolean> => {
    deps.onUserInteraction?.();
    if (compatConsumedAttemptKeys.has(attemptKey)) {
      return false;
    }

    const requestEpoch = sessionEpoch;
    const currentSnapshot = state.snapshot;
    if (!currentSnapshot.isAuthenticated || currentSnapshot.availableCredits <= 0) {
      return false;
    }

    compatConsumedAttemptKeys.add(attemptKey);

    try {
      await deps.authorizeLaunch("credited", currentSnapshot);
      if (sessionEpoch !== requestEpoch) {
        compatConsumedAttemptKeys.delete(attemptKey);
        return false;
      }
      const liveSnapshot = state.snapshot;
      if (!liveSnapshot.isAuthenticated || liveSnapshot.availableCredits <= 0) {
        compatConsumedAttemptKeys.delete(attemptKey);
        return false;
      }
      commit({
        ...state,
        snapshot: {
          ...liveSnapshot,
          availableCredits: liveSnapshot.availableCredits - 1,
        },
      });
      return true;
    } catch {
      compatConsumedAttemptKeys.delete(attemptKey);
      return false;
    }
  };

  /**
   * Temporary compatibility wrapper preserving un-migrated GameplayShell completion calls
   * on the exact same authoritative lifecycle state until Phase 3.17.2D.
   */
  const recordRunCompat = (
    gameSlug: string,
    gameTitle: string,
    rawRunScore: number,
    runMode: GameRunMode,
  ): void => {
    const liveSnapshot = state.snapshot;
    if (!liveSnapshot.isAuthenticated) {
      return;
    }

    const existing = state.gameStatsBySlug[gameSlug] ?? {
      personalBestScore: null,
      runsLogged: 0,
      creditedRuns: 0,
      decorativeRuns: 0,
    };

    const nextStatsEntry: GameRunStatEntry =
      runMode === "credited"
        ? {
            personalBestScore:
              existing.personalBestScore === null
                ? rawRunScore
                : Math.max(existing.personalBestScore, rawRunScore),
            runsLogged: existing.runsLogged + 1,
            creditedRuns: existing.creditedRuns + 1,
            decorativeRuns: existing.decorativeRuns,
          }
        : {
            personalBestScore: existing.personalBestScore,
            runsLogged: existing.runsLogged + 1,
            creditedRuns: existing.creditedRuns,
            decorativeRuns: existing.decorativeRuns + 1,
          };

    const { nowMs } = getTime();
    const modeLabel =
      runMode === "credited" ? "Credited Run (Mock)" : "Decorative Run";
    const activityItem: RecentActivityItem = {
      id: `act-run-${nextSeq()}-${nowMs}`,
      category: "game",
      title: `${gameTitle} — ${modeLabel}`,
      detail: `Raw score ${formatNumber(rawRunScore)} via temporary test adapter`,
      timeLabel: "Just now",
    };

    commit({
      ...state,
      gameStatsBySlug: {
        ...state.gameStatsBySlug,
        [gameSlug]: nextStatsEntry,
      },
      recentActivity: [
        activityItem,
        ...state.recentActivity.slice(0, MAX_RECENT_ACTIVITY_ITEMS - 1),
      ],
    });
  };

  return {
    getState,
    getEpoch,
    resetSession,
    advanceEpoch,
    launchGameAttempt,
    completeGameAttempt,
    abandonGameAttempt,
    failGameAttempt,
    applyLevelUnlock,
    redeemStoreReward,
    consumeCreditCompat,
    recordRunCompat,
  };
}

export type SessionCoordinator = ReturnType<typeof createSessionCoordinator>;
