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
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import { getIllustrativeLevelTier } from "@/mock-data/fixtures/levels.fixture";
import { getInitialInventoryForSnapshot } from "@/mock-data/fixtures/store.fixture";
import {
  fetchMockSessionSnapshot,
  simulateMockAttemptLaunch,
  simulateMockStoreRedemption,
} from "@/mock-data/mockClient";
import type {
  ActivityNotification,
  DevLeaderboardPresetEntry,
  DevPresetId,
  GameRunMode,
  GlobalLevel,
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  RecentActivityItem,
  StorePurchaseResult,
  StoreRewardItem,
} from "@/types/platform";

interface MockSessionContextValue {
  presetId: DevPresetId;
  activeDevPresetKey: string;
  snapshot: PlayerSessionSnapshot;
  inventoryItems: OwnerInventoryItem[];
  notifications: ActivityNotification[];
  recentActivity: RecentActivityItem[];
  isLoading: boolean;
  isLeaderboardEmpty: boolean;
  isEventsEmpty: boolean;
  networkError: string | null;
  isQrModalOpen: boolean;
  isNotificationsOpen: boolean;
  reducedMotion: boolean;
  selectPreset: (nextPreset: DevPresetId) => void;
  applyDevLeaderboardPreset: (entry: DevLeaderboardPresetEntry) => Promise<void>;
  applyAuthSession: (
    nextSnapshot: PlayerSessionSnapshot,
    nextPresetId?: DevPresetId
  ) => void;
  completeMockOnboarding: (nextSnapshot: PlayerSessionSnapshot) => void;
  logoutMockSession: () => void;
  consumeMockCreditForAttempt: (attemptKey: string) => Promise<boolean>;
  recordMockGameRun: (gameTitle: string, rawRunScore: number, runMode: GameRunMode) => void;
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

const DEFAULT_PRESET: DevPresetId = "level-3-active";

const MockSessionContext = createContext<MockSessionContextValue | null>(null);

export function MockSessionProvider({ children }: { children: ReactNode }) {
  const [presetId, setPresetId] = useState<DevPresetId>(DEFAULT_PRESET);
  const [activeDevPresetKey, setActiveDevPresetKey] = useState<string>(DEFAULT_PRESET);
  const [snapshot, setSnapshot] = useState<PlayerSessionSnapshot>(
    DEV_PRESETS[DEFAULT_PRESET].snapshot
  );
  const [inventoryItems, setInventoryItems] = useState<OwnerInventoryItem[]>(() =>
    getInitialInventoryForSnapshot(DEV_PRESETS[DEFAULT_PRESET].snapshot, DEFAULT_PRESET)
  );
  const [notifications, setNotifications] = useState<ActivityNotification[]>(
    DEV_PRESETS[DEFAULT_PRESET].notifications
  );
  const [recentActivity, setRecentActivity] = useState<RecentActivityItem[]>(
    DEV_PRESETS[DEFAULT_PRESET].recentActivity
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isLeaderboardEmpty, setIsLeaderboardEmpty] = useState(false);
  const [isEventsEmpty, setIsEventsEmpty] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const consumedAttemptsRef = useRef<Set<string>>(new Set());
  const storePurchaseLockRef = useRef<boolean>(false);
  const snapshotRef = useRef<PlayerSessionSnapshot>(snapshot);

  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? "true" : "false";
  }, [reducedMotion]);

  const loadPreset = useCallback(async (targetId: DevPresetId, bypassSimulatedFail = false) => {
    consumedAttemptsRef.current.clear();
    setPresetId(targetId);
    setActiveDevPresetKey(targetId);
    setNotifications(DEV_PRESETS[targetId].notifications);
    setRecentActivity(DEV_PRESETS[targetId].recentActivity);
    setIsLeaderboardEmpty(false);
    setIsEventsEmpty(false);
    setIsLoading(true);
    setNetworkError(null);

    try {
      const nextSnapshot = await fetchMockSessionSnapshot(
        targetId,
        bypassSimulatedFail ? false : DEV_PRESETS[targetId].simulateNetworkFailure
      );
      setSnapshot(nextSnapshot);
      setInventoryItems(getInitialInventoryForSnapshot(nextSnapshot, targetId));
    } catch (error) {
      setSnapshot(DEV_PRESETS[targetId].snapshot);
      setInventoryItems(
        getInitialInventoryForSnapshot(DEV_PRESETS[targetId].snapshot, targetId)
      );
      setNetworkError(
        error instanceof Error ? error.message : "Simulated connection failure."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const selectPreset = useCallback(
    (nextPreset: DevPresetId) => {
      void loadPreset(nextPreset);
    },
    [loadPreset]
  );

  const applyDevLeaderboardPreset = useCallback(async (entry: DevLeaderboardPresetEntry) => {
    consumedAttemptsRef.current.clear();
    setPresetId(entry.basePresetId);
    setActiveDevPresetKey(entry.key);
    setNotifications(entry.notifications);
    setRecentActivity(entry.recentActivity);
    setIsLeaderboardEmpty(Boolean(entry.simulateEmptyLeaderboard));
    setIsEventsEmpty(Boolean(entry.simulateEmptyEvents));
    setIsLoading(true);
    setNetworkError(null);

    try {
      await new Promise((resolve) => {
        setTimeout(resolve, 240);
      });
      setSnapshot(entry.snapshot);
      setInventoryItems(
        entry.initialInventoryOverride ??
          getInitialInventoryForSnapshot(entry.snapshot, entry.basePresetId)
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const applyAuthSession = useCallback(
    (nextSnapshot: PlayerSessionSnapshot, nextPresetId: DevPresetId = "level-3-active") => {
      consumedAttemptsRef.current.clear();
      setPresetId(nextPresetId);
      setActiveDevPresetKey(nextPresetId);
      setSnapshot(nextSnapshot);
      setInventoryItems(getInitialInventoryForSnapshot(nextSnapshot, nextPresetId));
      setNotifications(DEV_PRESETS[nextPresetId].notifications);
      setRecentActivity(
        nextSnapshot.hasCompletedOnboarding
          ? DEV_PRESETS[nextPresetId].recentActivity
          : []
      );
      setIsLeaderboardEmpty(false);
      setIsEventsEmpty(false);
      setNetworkError(null);
    },
    []
  );

  const completeMockOnboarding = useCallback((nextSnapshot: PlayerSessionSnapshot) => {
    consumedAttemptsRef.current.clear();
    setPresetId("level-0-explorer");
    setActiveDevPresetKey("level-0-explorer");
    setSnapshot(nextSnapshot);
    setInventoryItems([]);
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
    consumedAttemptsRef.current.clear();
    setPresetId("logged-out");
    setActiveDevPresetKey("logged-out");
    setSnapshot(DEV_PRESETS["logged-out"].snapshot);
    setInventoryItems([]);
    setNotifications([]);
    setRecentActivity([]);
    setIsLeaderboardEmpty(false);
    setIsEventsEmpty(false);
    setNetworkError(null);
  }, []);

  const consumeMockCreditForAttempt = useCallback(async (attemptKey: string): Promise<boolean> => {
    if (consumedAttemptsRef.current.has(attemptKey)) {
      return false;
    }

    const currentSnapshot = snapshotRef.current;
    if (!currentSnapshot.isAuthenticated || currentSnapshot.availableCredits <= 0) {
      return false;
    }

    consumedAttemptsRef.current.add(attemptKey);

    try {
      await simulateMockAttemptLaunch("credited", currentSnapshot);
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
  }, []);

  const recordMockGameRun = useCallback(
    (gameTitle: string, rawRunScore: number, runMode: GameRunMode) => {
      if (!snapshotRef.current.isAuthenticated) {
        return;
      }

      const modeLabel = runMode === "credited" ? "Credited Run (Mock)" : "Decorative Run";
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

    const nextTier = getIllustrativeLevelTier(targetLevel);
    const nextCap = nextTier.illustrativeCap;
    const nextRemaining =
      nextCap === null ? null : Math.max(0, nextCap - current.balances.officialPoints);

    setSnapshot((prev) => {
      if (!prev.isAuthenticated || targetLevel !== prev.levelInfo.currentLevel + 1) {
        return prev;
      }
      if (prev.levelInfo.currentLevel > 0 && !prev.levelInfo.isCapReached) {
        return prev;
      }
      const cap = nextTier.illustrativeCap;
      const room = cap === null ? null : Math.max(0, cap - prev.balances.officialPoints);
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
        const result = await simulateMockStoreRedemption(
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
    const recoveryTarget: DevPresetId =
      presetId === "spotty-connectivity" ? "level-3-active" : presetId;
    void loadPreset(recoveryTarget, true);
  }, [loadPreset, presetId]);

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
      snapshot,
      inventoryItems,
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
      selectPreset,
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
      snapshot,
      inventoryItems,
      notifications,
      recentActivity,
      isLoading,
      isLeaderboardEmpty,
      isEventsEmpty,
      networkError,
      isQrModalOpen,
      isNotificationsOpen,
      reducedMotion,
      selectPreset,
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
    <MockSessionContext.Provider value={value}>{children}</MockSessionContext.Provider>
  );
}

export function useMockSession(): MockSessionContextValue {
  const ctx = useContext(MockSessionContext);
  if (!ctx) {
    throw new Error("useMockSession must be used inside MockSessionProvider.");
  }
  return ctx;
}
