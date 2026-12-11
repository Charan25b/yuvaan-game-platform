"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { formatNumber } from "@/lib/format";
import {
  authorizeAttemptLaunch,
  checkSessionConnectivity,
  deriveInitialInventory,
  getLevelTierMetadata,
  probeCampusQrCode as _unusedProbeRef,
  processStoreRedemption,
  SESSION_DEFAULT_SNAPSHOT,
} from "@/services/sessionService";
import type {
  ActivityNotification,
  DevLeaderboardPresetEntry,
  DevPresetEntry,
  GameRunMode,
  GameRunStatEntry,
  GlobalLevel,
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  RecentActivityItem,
  StorePurchaseResult,
  StoreRewardItem,
} from "@/types/platform";

// Retain explicit service usage import reference cleanly
void _unusedProbeRef;

interface MockSessionContextValue {
  presetId: string;
  activeDevPresetKey: string;
  isSimulatedNetworkFailure: boolean;
  snapshot: PlayerSessionSnapshot;
  inventoryItems: OwnerInventoryItem[];
  gameStatsBySlug: Record<string, GameRunStatEntry>;
  notifications: ActivityNotification[];
  recentActivity: RecentActivityItem[];
  isLoading: boolean;
  isLeaderboardEmpty: boolean;
  isEventsEmpty: boolean;
  networkError: string | null;
  isQrModalOpen: boolean;
  isNotificationsOpen: boolean;
  reducedMotion: boolean;
  applyDevCorePreset: (entry: DevPresetEntry) => Promise<void>;
  applyDevLeaderboardPreset: (entry: DevLeaderboardPresetEntry) => Promise<void>;
  applyAuthSession: (
    nextSnapshot: PlayerSessionSnapshot,
    nextPresetId?: string
  ) => void;
  completeMockOnboarding: (nextSnapshot: PlayerSessionSnapshot) => void;
  logoutMockSession: () => void;
  consumeMockCreditForAttempt: (attemptKey: string) => Promise<boolean>;
  recordMockGameRun: (
    gameSlug: string,
    gameTitle: string,
    rawRunScore: number,
    runMode: GameRunMode
  ) => void;
  applyMockLevelUnlock: (targetLevel: GlobalLevel) => boolean;
  redeemStoreReward: (
    reward: StoreRewardItem,
    method: "redeemable-points" | "real-money-placeholder"
  ) => Promise<StorePurchaseResult>;
  retryLoad: () => void;
  openQrModal: () => void;
  closeQrModal: () => void;
  toggleNotifications: () => void;
  closeNotifications: () => void;
  toggleReducedMotion: () => void;
}

const MockSessionContext = createContext<MockSessionContextValue | null>(null);

export function MockSessionProvider({ children }: { children: ReactNode }) {
  const [presetId, setPresetId] = useState<string>("guest");
  const [activeDevPresetKey, setActiveDevPresetKey] = useState<string>("guest");
  const [isSimulatedNetworkFailure, setIsSimulatedNetworkFailure] = useState(false);
  const [snapshot, setSnapshot] = useState<PlayerSessionSnapshot>(
    SESSION_DEFAULT_SNAPSHOT
  );
  const [inventoryItems, setInventoryItems] = useState<OwnerInventoryItem[]>([]);
  const [gameStatsBySlug, setGameStatsBySlug] = useState<
    Record<string, GameRunStatEntry>
  >({});
  const [notifications, setNotifications] = useState<ActivityNotification[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLeaderboardEmpty, setIsLeaderboardEmpty] = useState(false);
  const [isEventsEmpty, setIsEventsEmpty] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const consumedAttemptsRef = useRef<Set<string>>(new Set());
  const storePurchaseLockRef = useRef<boolean>(false);
  const hasUserInteractedRef = useRef<boolean>(false);
  const snapshotRef = useRef<PlayerSessionSnapshot>(snapshot);

  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? "true" : "false";
  }, [reducedMotion]);

  // Development-only preset hydration: completely eliminated from production bundles.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") {
      return;
    }

    let cancelled = false;
    void import("@/mock-data/fixtures/devPresets.fixture").then((mod) => {
      if (cancelled || hasUserInteractedRef.current) {
        return;
      }
      const initialDevEntry = mod.DEV_PRESETS["level-3-active"];
      setPresetId(initialDevEntry.id);
      setActiveDevPresetKey(initialDevEntry.id);
      setIsSimulatedNetworkFailure(initialDevEntry.simulateNetworkFailure);
      setSnapshot(initialDevEntry.snapshot);
      setInventoryItems(
        initialDevEntry.initialInventory ??
          deriveInitialInventory(initialDevEntry.snapshot)
      );
      setGameStatsBySlug(initialDevEntry.initialGameStats ?? {});
      setNotifications(initialDevEntry.notifications);
      setRecentActivity(initialDevEntry.recentActivity);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const applyDevCorePreset = useCallback(async (entry: DevPresetEntry) => {
    hasUserInteractedRef.current = true;
    consumedAttemptsRef.current.clear();
    setPresetId(entry.id);
    setActiveDevPresetKey(entry.id);
    setIsSimulatedNetworkFailure(entry.simulateNetworkFailure);
    setNotifications(entry.notifications);
    setRecentActivity(entry.recentActivity);
    setIsLeaderboardEmpty(false);
    setIsEventsEmpty(false);
    setIsLoading(true);
    setNetworkError(null);

    try {
      await checkSessionConnectivity(entry.simulateNetworkFailure);
      setSnapshot(entry.snapshot);
      setInventoryItems(
        entry.initialInventory ?? deriveInitialInventory(entry.snapshot)
      );
      setGameStatsBySlug(entry.initialGameStats ?? {});
    } catch (error) {
      setSnapshot(entry.snapshot);
      setInventoryItems(
        entry.initialInventory ?? deriveInitialInventory(entry.snapshot)
      );
      setGameStatsBySlug(entry.initialGameStats ?? {});
      setNetworkError(
        error instanceof Error ? error.message : "Simulated connection failure."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const applyDevLeaderboardPreset = useCallback(
    async (entry: DevLeaderboardPresetEntry) => {
      hasUserInteractedRef.current = true;
      consumedAttemptsRef.current.clear();
      setPresetId(entry.basePresetId);
      setActiveDevPresetKey(entry.key);
      setIsSimulatedNetworkFailure(false);
      setNotifications(entry.notifications);
      setRecentActivity(entry.recentActivity);
      setIsLeaderboardEmpty(Boolean(entry.simulateEmptyLeaderboard));
      setIsEventsEmpty(Boolean(entry.simulateEmptyEvents));
      setIsLoading(true);
      setNetworkError(null);

      try {
        await checkSessionConnectivity(false);
        setSnapshot(entry.snapshot);
        setInventoryItems(
          entry.initialInventoryOverride ??
            deriveInitialInventory(entry.snapshot)
        );
        setGameStatsBySlug(entry.initialGameStatsOverride ?? {});
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const applyAuthSession = useCallback(
    (
      nextSnapshot: PlayerSessionSnapshot,
      nextPresetId: string = "authenticated"
    ) => {
      hasUserInteractedRef.current = true;
      consumedAttemptsRef.current.clear();
      setPresetId(nextPresetId);
      setActiveDevPresetKey(nextPresetId);
      setIsSimulatedNetworkFailure(false);
      setSnapshot(nextSnapshot);
      setInventoryItems(deriveInitialInventory(nextSnapshot));
      setGameStatsBySlug({});
      setNotifications([]);
      setRecentActivity([]);
      setIsLeaderboardEmpty(false);
      setIsEventsEmpty(false);
      setNetworkError(null);
    },
    []
  );

  const completeMockOnboarding = useCallback((nextSnapshot: PlayerSessionSnapshot) => {
    hasUserInteractedRef.current = true;
    consumedAttemptsRef.current.clear();
    setPresetId("authenticated");
    setActiveDevPresetKey("authenticated");
    setIsSimulatedNetworkFailure(false);
    setSnapshot(nextSnapshot);
    setInventoryItems([]);
    setGameStatsBySlug({});
    setNotifications([
      {
        id: "notif-onboarded",
        title: "Level 0 Player Pass Active",
        detail:
          "Play any mini-game right away, or scan a Level 1 campus QR to unlock Official Competition Points.",
        timeLabel: "Just now",
        tone: "info",
      },
    ]);
    setRecentActivity([
      {
        id: "act-onboarded",
        category: "team",
        title: "Player Pass Created",
        detail: "Started at Level 0 with Open Access to all mini-games.",
        timeLabel: "Just now",
      },
    ]);
    setIsLeaderboardEmpty(false);
    setIsEventsEmpty(false);
    setNetworkError(null);
  }, []);

  const logoutMockSession = useCallback(() => {
    hasUserInteractedRef.current = true;
    consumedAttemptsRef.current.clear();
    setPresetId("guest");
    setActiveDevPresetKey("guest");
    setIsSimulatedNetworkFailure(false);
    setSnapshot(SESSION_DEFAULT_SNAPSHOT);
    setInventoryItems([]);
    setGameStatsBySlug({});
    setNotifications([]);
    setRecentActivity([]);
    setIsLeaderboardEmpty(false);
    setIsEventsEmpty(false);
    setNetworkError(null);
  }, []);

  const consumeMockCreditForAttempt = useCallback(
    async (attemptKey: string): Promise<boolean> => {
      hasUserInteractedRef.current = true;
      if (consumedAttemptsRef.current.has(attemptKey)) {
        return false;
      }

      const currentSnapshot = snapshotRef.current;
      if (!currentSnapshot.isAuthenticated || currentSnapshot.availableCredits <= 0) {
        return false;
      }

      consumedAttemptsRef.current.add(attemptKey);

      try {
        await authorizeAttemptLaunch("credited", currentSnapshot);
        setSnapshot((prev) => {
          if (!prev.isAuthenticated || prev.availableCredits <= 0) {
            return prev;
          }
          return {
            ...prev,
            availableCredits: prev.availableCredits - 1,
          };
        });
        return true;
      } catch {
        consumedAttemptsRef.current.delete(attemptKey);
        return false;
      }
    },
    []
  );

  const recordMockGameRun = useCallback(
    (
      gameSlug: string,
      gameTitle: string,
      rawRunScore: number,
      runMode: GameRunMode
    ) => {
      if (!snapshotRef.current.isAuthenticated) {
        return;
      }

      setGameStatsBySlug((prev) => {
        const existing = prev[gameSlug] ?? {
          personalBestScore: null,
          runsLogged: 0,
          creditedRuns: 0,
          decorativeRuns: 0,
        };

        if (runMode === "credited") {
          const nextBest =
            existing.personalBestScore === null
              ? rawRunScore
              : Math.max(existing.personalBestScore, rawRunScore);
          return {
            ...prev,
            [gameSlug]: {
              personalBestScore: nextBest,
              runsLogged: existing.runsLogged + 1,
              creditedRuns: existing.creditedRuns + 1,
              decorativeRuns: existing.decorativeRuns,
            },
          };
        }

        // Preserve strict distinction: decorative runs increment run counters
        // without altering credited personalBestScore.
        return {
          ...prev,
          [gameSlug]: {
            personalBestScore: existing.personalBestScore,
            runsLogged: existing.runsLogged + 1,
            creditedRuns: existing.creditedRuns,
            decorativeRuns: existing.decorativeRuns + 1,
          },
        };
      });

      const modeLabel =
        runMode === "credited" ? "Credited Run (Mock)" : "Decorative Run";
      setRecentActivity((prev) => [
        {
          id: `act-run-${Date.now()}`,
          category: "game",
          title: `${gameTitle} — ${modeLabel}`,
          detail: `Raw score ${formatNumber(rawRunScore)} via temporary test adapter`,
          timeLabel: "Just now",
        },
        ...prev.slice(0, 5),
      ]);
    },
    []
  );

  const applyMockLevelUnlock = useCallback((targetLevel: GlobalLevel): boolean => {
    const current = snapshotRef.current;
    const { currentLevel, isCapReached } = current.levelInfo;
    if (!current.isAuthenticated) {
      return false;
    }
    if (targetLevel !== currentLevel + 1) {
      return false;
    }
    if (currentLevel > 0 && !isCapReached) {
      return false;
    }

    const nextTier = getLevelTierMetadata(targetLevel);
    const nextCap = nextTier.illustrativeCap;
    const nextRemaining =
      nextCap === null
        ? null
        : Math.max(0, nextCap - current.balances.officialPoints);

    setSnapshot((prev) => {
      if (
        !prev.isAuthenticated ||
        targetLevel !== prev.levelInfo.currentLevel + 1
      ) {
        return prev;
      }
      if (prev.levelInfo.currentLevel > 0 && !prev.levelInfo.isCapReached) {
        return prev;
      }
      const cap = nextTier.illustrativeCap;
      const room =
        cap === null ? null : Math.max(0, cap - prev.balances.officialPoints);
      return {
        ...prev,
        levelInfo: {
          currentLevel: targetLevel,
          levelTitle: nextTier.title,
          officialScoreCap: cap,
          remainingCapRoom: room,
          isCapReached: cap !== null && prev.balances.officialPoints >= cap,
          isOfficialScoringUnlocked: true,
        },
      };
    });

    setNotifications((prev) => [
      {
        id: `notif-lvl-unlock-${targetLevel}-${Date.now()}`,
        title: `Level ${targetLevel} Unlocked`,
        detail:
          nextCap === null
            ? `${nextTier.title} unlocked — Official Competition Points are now uncapped.`
            : `${nextTier.title} unlocked — illustrative Official cap updated to ${formatNumber(nextCap)} (${formatNumber(nextRemaining ?? 0)} room).`,
        timeLabel: "Just now",
        tone: "official",
      },
      ...prev.slice(0, 4),
    ]);

    setRecentActivity((prev) => [
      {
        id: `act-lvl-unlock-${targetLevel}-${Date.now()}`,
        category: "qr",
        title: `Level ${targetLevel} Campus QR Unlocked`,
        detail:
          nextCap === null
            ? `${nextTier.title} tier activated (Uncapped Official Competition Points).`
            : `${nextTier.title} tier activated (Illustrative cap: ${formatNumber(nextCap)}).`,
        timeLabel: "Just now",
      },
      ...prev.slice(0, 5),
    ]);

    return true;
  }, []);

  const redeemStoreReward = useCallback(
    async (
      reward: StoreRewardItem,
      method: "redeemable-points" | "real-money-placeholder"
    ): Promise<StorePurchaseResult> => {
      if (storePurchaseLockRef.current) {
        return {
          status: "error",
          message: "Another store action is already in progress.",
        };
      }

      storePurchaseLockRef.current = true;
      try {
        const result = await processStoreRedemption(
          reward,
          snapshotRef.current,
          method
        );

        if (result.status === "success" && result.newInventoryItem) {
          const item = result.newInventoryItem;
          setSnapshot((prev) => {
            if (!prev.isAuthenticated) {
              return prev;
            }
            const nextRedeemable =
              method === "redeemable-points" && reward.redeemableCost !== null
                ? Math.max(0, prev.balances.redeemablePoints - reward.redeemableCost)
                : prev.balances.redeemablePoints;
            return {
              ...prev,
              balances: {
                ...prev.balances,
                redeemablePoints: nextRedeemable,
              },
            };
          });

          setInventoryItems((prev) => [item, ...prev]);
          setNotifications((prev) => [
            {
              id: `notif-store-${Date.now()}`,
              title:
                method === "redeemable-points"
                  ? "Reward Redeemed (Mock)"
                  : "Placeholder Cash Order Logged",
              detail: `${reward.title} added to your Profile Inventory.`,
              timeLabel: "Just now",
              tone: method === "redeemable-points" ? "redeemable" : "info",
            },
            ...prev.slice(0, 4),
          ]);
          setRecentActivity((prev) => [
            {
              id: `act-store-${Date.now()}`,
              category: "store",
              title: `${reward.title} Acquired`,
              detail:
                method === "redeemable-points" && reward.redeemableCost !== null
                  ? `Spent ${formatNumber(reward.redeemableCost)} Redeemable Game Points.`
                  : "Initiated illustrative cash checkout placeholder (no payment processed).",
              timeLabel: "Just now",
            },
            ...prev.slice(0, 5),
          ]);
        }

        return result;
      } finally {
        storePurchaseLockRef.current = false;
      }
    },
    []
  );

  const retryLoad = useCallback(() => {
    const recoverDevFailure = isSimulatedNetworkFailure;
    hasUserInteractedRef.current = true;
    setIsLoading(true);
    setNetworkError(null);
    setIsSimulatedNetworkFailure(false);

    void checkSessionConnectivity(false)
      .then(() => {
        if (process.env.NODE_ENV === "development" && recoverDevFailure) {
          return import("@/mock-data/fixtures/devPresets.fixture").then((mod) => {
            const recovered = mod.DEV_PRESETS["level-3-active"];
            setPresetId(recovered.id);
            setActiveDevPresetKey(recovered.id);
            setSnapshot(recovered.snapshot);
            setInventoryItems(
              recovered.initialInventory ??
                deriveInitialInventory(recovered.snapshot)
            );
            setGameStatsBySlug(recovered.initialGameStats ?? {});
            setNotifications(recovered.notifications);
            setRecentActivity(recovered.recentActivity);
          });
        }
        return undefined;
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [isSimulatedNetworkFailure]);

  const openQrModal = useCallback(() => {
    setIsNotificationsOpen(false);
    setIsQrModalOpen(true);
  }, []);

  const closeQrModal = useCallback(() => {
    setIsQrModalOpen(false);
  }, []);

  const toggleNotifications = useCallback(() => {
    setIsQrModalOpen(false);
    setIsNotificationsOpen((prev) => !prev);
  }, []);

  const closeNotifications = useCallback(() => {
    setIsNotificationsOpen(false);
  }, []);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => !prev);
  }, []);

  const value = useMemo<MockSessionContextValue>(
    () => ({
      presetId,
      activeDevPresetKey,
      isSimulatedNetworkFailure,
      snapshot,
      inventoryItems,
      gameStatsBySlug,
      notifications,
      recentActivity,
      isLoading,
      isLeaderboardEmpty:
        process.env.NODE_ENV === "development" ? isLeaderboardEmpty : false,
      isEventsEmpty:
        process.env.NODE_ENV === "development" ? isEventsEmpty : false,
      networkError,
      isQrModalOpen,
      isNotificationsOpen,
      reducedMotion,
      applyDevCorePreset,
      applyDevLeaderboardPreset,
      applyAuthSession,
      completeMockOnboarding,
      logoutMockSession,
      consumeMockCreditForAttempt,
      recordMockGameRun,
      applyMockLevelUnlock,
      redeemStoreReward,
      retryLoad,
      openQrModal,
      closeQrModal,
      toggleNotifications,
      closeNotifications,
      toggleReducedMotion,
    }),
    [
      presetId,
      activeDevPresetKey,
      isSimulatedNetworkFailure,
      snapshot,
      inventoryItems,
      gameStatsBySlug,
      notifications,
      recentActivity,
      isLoading,
      isLeaderboardEmpty,
      isEventsEmpty,
      networkError,
      isQrModalOpen,
      isNotificationsOpen,
      reducedMotion,
      applyDevCorePreset,
      applyDevLeaderboardPreset,
      applyAuthSession,
      completeMockOnboarding,
      logoutMockSession,
      consumeMockCreditForAttempt,
      recordMockGameRun,
      applyMockLevelUnlock,
      redeemStoreReward,
      retryLoad,
      openQrModal,
      closeQrModal,
      toggleNotifications,
      closeNotifications,
      toggleReducedMotion,
    ]
  );

  return (
    <MockSessionContext.Provider value={value}>
      {children}
    </MockSessionContext.Provider>
  );
}

export function useMockSession(): MockSessionContextValue {
  const ctx = useContext(MockSessionContext);
  if (!ctx) {
    throw new Error("useMockSession must be used inside MockSessionProvider.");
  }
  return ctx;
}
