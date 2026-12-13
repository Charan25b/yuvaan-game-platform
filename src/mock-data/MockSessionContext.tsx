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
import {
  createInitialLifecycleState,
  createSessionCoordinator,
  type CoordinatorAbandonOutcome,
  type CoordinatorCompleteOutcome,
  type CoordinatorFailOutcome,
  type CoordinatorLaunchOutcome,
  type SessionCoordinator,
} from "@/mock-data/sessionCoordinator";
import { assertValidPlayerCharacterTeam } from "@/mock-data/characterTeamMapping";
import type { SessionLifecycleState } from "@/mock-data/sessionLifecycle";
import {
  buildPersistedSessionEnvelope,
  deriveSessionNamespace,
  hydrateSessionFromStorage,
  loadAndRecoverNamespace,
  persistGuestLogoutMarker,
  persistSessionState,
  removeSessionNamespace,
} from "@/mock-data/sessionPersistence";
import {
  authorizeAttemptLaunch,
  checkSessionConnectivity,
  deriveInitialInventory,
  probeCampusQrCode as _unusedProbeRef,
  processStoreRedemption,
  SESSION_DEFAULT_SNAPSHOT,
} from "@/services/sessionService";
import type {
  ActivityNotification,
  DevLeaderboardPresetEntry,
  DevPresetEntry,
  GameAttemptRecord,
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

export type {
  CoordinatorAbandonOutcome,
  CoordinatorCompleteOutcome,
  CoordinatorFailOutcome,
  CoordinatorLaunchOutcome,
};

interface MockSessionContextValue {
  presetId: string;
  activeDevPresetKey: string;
  isSimulatedNetworkFailure: boolean;
  snapshot: PlayerSessionSnapshot;
  attempts: GameAttemptRecord[];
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
  launchGameAttempt: (
    gameSlug: string,
    runMode: GameRunMode
  ) => Promise<CoordinatorLaunchOutcome>;
  completeGameAttempt: (
    attemptId: string,
    rawScore: number,
    gameTitle?: string
  ) => CoordinatorCompleteOutcome;
  abandonGameAttempt: (attemptId: string) => CoordinatorAbandonOutcome;
  failGameAttempt: (
    attemptId: string,
    errorMessage?: string
  ) => CoordinatorFailOutcome;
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

function createPersistenceSignature(
  presetId: string,
  activeDevPresetKey: string,
  state: SessionLifecycleState,
  inventoryItems: OwnerInventoryItem[],
  notifications: ActivityNotification[],
  isLeaderboardEmpty: boolean,
  isEventsEmpty: boolean
): string | null {
  const envelope = buildPersistedSessionEnvelope({
    presetId,
    activeDevPresetKey,
    state,
    inventoryItems,
    notifications,
    isLeaderboardEmpty,
    isEventsEmpty,
    savedAt: "",
  });
  if (!envelope) {
    return null;
  }
  return JSON.stringify({
    namespace: envelope.namespace,
    payload: envelope.payload,
  });
}

export function MockSessionProvider({ children }: { children: ReactNode }) {
  const [presetId, setPresetId] = useState<string>("guest");
  const [activeDevPresetKey, setActiveDevPresetKey] = useState<string>("guest");
  const [isSimulatedNetworkFailure, setIsSimulatedNetworkFailure] = useState(false);
  const [lifecycleState, setLifecycleState] = useState<SessionLifecycleState>(() =>
    createInitialLifecycleState(SESSION_DEFAULT_SNAPSHOT)
  );
  const [inventoryItems, setInventoryItems] = useState<OwnerInventoryItem[]>([]);
  const [notifications, setNotifications] = useState<ActivityNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLeaderboardEmpty, setIsLeaderboardEmpty] = useState(false);
  const [isEventsEmpty, setIsEventsEmpty] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const hasHydratedRef = useRef<boolean>(false);
  const hasUserInteractedRef = useRef<boolean>(false);
  const lastPersistedSignatureRef = useRef<string | null>(null);
  const coordinatorRef = useRef<SessionCoordinator | null>(null);

  const getCoordinator = useCallback((): SessionCoordinator => {
    if (!coordinatorRef.current) {
      coordinatorRef.current = createSessionCoordinator({
        authorizeLaunch: authorizeAttemptLaunch,
        processStoreRedemption,
        onCommitLifecycleState: (nextState) => {
          setLifecycleState(nextState);
        },
        onUserInteraction: () => {
          hasUserInteractedRef.current = true;
        },
      });
    }
    return coordinatorRef.current;
  }, []);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? "true" : "false";
  }, [reducedMotion]);

  // Hydrate versioned browser-tab session after mount so SSR and initial render match cleanly.
  useEffect(() => {
    let cancelled = false;

    void Promise.resolve()
      .then(() => {
        if (cancelled || hasUserInteractedRef.current) {
          return undefined;
        }

        const outcome = hydrateSessionFromStorage(new Date().toISOString());

        if (outcome.status === "restored") {
          const coordinator = getCoordinator();
          coordinator.advanceEpoch();
          setPresetId(outcome.meta.presetId);
          setActiveDevPresetKey(outcome.meta.activeDevPresetKey);
          setIsSimulatedNetworkFailure(false);
          coordinator.resetSession({
            snapshot: outcome.state.snapshot,
            attempts: outcome.state.attempts,
            gameStatsBySlug: outcome.state.gameStatsBySlug,
            recentActivity: outcome.state.recentActivity,
            markUserInteracted: false,
          });
          setInventoryItems(outcome.meta.inventoryItems);
          setNotifications(outcome.meta.notifications);
          setIsLeaderboardEmpty(outcome.meta.isLeaderboardEmpty);
          setIsEventsEmpty(outcome.meta.isEventsEmpty);
          setNetworkError(null);
          lastPersistedSignatureRef.current =
            outcome.recoveredInterruptedCount === 0
              ? createPersistenceSignature(
                  outcome.meta.presetId,
                  outcome.meta.activeDevPresetKey,
                  outcome.state,
                  outcome.meta.inventoryItems,
                  outcome.meta.notifications,
                  outcome.meta.isLeaderboardEmpty,
                  outcome.meta.isEventsEmpty
                )
              : null;
          hasHydratedRef.current = true;
          setIsLoading(false);
          return undefined;
        }

        if (
          outcome.status === "explicit-guest" ||
          process.env.NODE_ENV !== "development"
        ) {
          if (
            outcome.status === "corrupted" &&
            process.env.NODE_ENV === "development"
          ) {
            console.warn(
              "[mock-session] Reset corrupted session storage entry:",
              outcome.reason
            );
          }
          lastPersistedSignatureRef.current =
            outcome.status === "explicit-guest" ? "__guest__" : null;
          hasHydratedRef.current = true;
          setIsLoading(false);
          return undefined;
        }

        if (outcome.status === "corrupted") {
          console.warn(
            "[mock-session] Reset corrupted dev session storage entry:",
            outcome.reason
          );
        }

        // Development-only preset hydration: completely eliminated from production bundles.
        return import("@/mock-data/fixtures/devPresets.fixture").then((mod) => {
          if (cancelled || hasUserInteractedRef.current) {
            return;
          }
          const initialDevEntry = mod.DEV_PRESETS["level-3-active"];
          setPresetId(initialDevEntry.id);
          setActiveDevPresetKey(initialDevEntry.id);
          setIsSimulatedNetworkFailure(initialDevEntry.simulateNetworkFailure);
          getCoordinator().resetSession({
            snapshot: initialDevEntry.snapshot,
            gameStatsBySlug: initialDevEntry.initialGameStats ?? {},
            recentActivity: initialDevEntry.recentActivity,
            markUserInteracted: false,
          });
          setInventoryItems(
            initialDevEntry.initialInventory ??
              deriveInitialInventory(initialDevEntry.snapshot)
          );
          setNotifications(initialDevEntry.notifications);
          hasHydratedRef.current = true;
          setIsLoading(false);
        });
      })
      .catch(() => {
        if (cancelled || hasUserInteractedRef.current) {
          return;
        }
        hasHydratedRef.current = true;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [getCoordinator]);

  // Persist authoritative authenticated mock session changes after hydration completes.
  useEffect(() => {
    if (!hasHydratedRef.current || isLoading) {
      return;
    }
    if (!lifecycleState.snapshot.isAuthenticated) {
      return;
    }

    const signature = createPersistenceSignature(
      presetId,
      activeDevPresetKey,
      lifecycleState,
      inventoryItems,
      notifications,
      isLeaderboardEmpty,
      isEventsEmpty
    );
    if (!signature || signature === lastPersistedSignatureRef.current) {
      return;
    }

    const saved = persistSessionState({
      presetId,
      activeDevPresetKey,
      state: lifecycleState,
      inventoryItems,
      notifications,
      isLeaderboardEmpty,
      isEventsEmpty,
      savedAt: new Date().toISOString(),
    });
    if (saved.ok) {
      lastPersistedSignatureRef.current = signature;
    } else if (process.env.NODE_ENV === "development") {
      console.warn(
        "[mock-session] Unable to persist mock session state to sessionStorage."
      );
    }
  }, [
    lifecycleState,
    inventoryItems,
    notifications,
    presetId,
    activeDevPresetKey,
    isLeaderboardEmpty,
    isEventsEmpty,
    isLoading,
  ]);

  const applyDevCorePreset = useCallback(
    async (entry: DevPresetEntry) => {
      if (entry.snapshot.isAuthenticated && entry.snapshot.player) {
        assertValidPlayerCharacterTeam(entry.snapshot.player, {
          requireAssignment: true,
        });
      }
      const coordinator = getCoordinator();
      hasUserInteractedRef.current = true;
      const opEpoch = coordinator.advanceEpoch();
      let activeEpoch = opEpoch;

      setPresetId(entry.id);
      setActiveDevPresetKey(entry.id);
      setIsSimulatedNetworkFailure(entry.simulateNetworkFailure);
      setNotifications(entry.notifications);
      setIsLeaderboardEmpty(false);
      setIsEventsEmpty(false);
      setIsLoading(true);
      setNetworkError(null);

      try {
        await checkSessionConnectivity(entry.simulateNetworkFailure);
        if (coordinator.getEpoch() !== opEpoch) {
          return;
        }
        activeEpoch = coordinator.resetSession({
          snapshot: entry.snapshot,
          gameStatsBySlug: entry.initialGameStats ?? {},
          recentActivity: entry.recentActivity,
        });
        setInventoryItems(
          entry.initialInventory ?? deriveInitialInventory(entry.snapshot)
        );
        hasHydratedRef.current = true;
        if (!entry.snapshot.isAuthenticated) {
          persistGuestLogoutMarker();
          lastPersistedSignatureRef.current = "__guest__";
        } else {
          lastPersistedSignatureRef.current = null;
        }
      } catch (error) {
        if (coordinator.getEpoch() !== opEpoch) {
          return;
        }
        activeEpoch = coordinator.resetSession({
          snapshot: entry.snapshot,
          gameStatsBySlug: entry.initialGameStats ?? {},
          recentActivity: entry.recentActivity,
        });
        setInventoryItems(
          entry.initialInventory ?? deriveInitialInventory(entry.snapshot)
        );
        hasHydratedRef.current = true;
        if (!entry.snapshot.isAuthenticated) {
          persistGuestLogoutMarker();
          lastPersistedSignatureRef.current = "__guest__";
        } else {
          lastPersistedSignatureRef.current = null;
        }
        setNetworkError(
          error instanceof Error ? error.message : "Simulated connection failure."
        );
      } finally {
        if (coordinator.getEpoch() === activeEpoch) {
          hasHydratedRef.current = true;
          setIsLoading(false);
        }
      }
    },
    [getCoordinator]
  );

  const applyDevLeaderboardPreset = useCallback(
    async (entry: DevLeaderboardPresetEntry) => {
      if (entry.snapshot.isAuthenticated && entry.snapshot.player) {
        assertValidPlayerCharacterTeam(entry.snapshot.player, {
          requireAssignment: true,
        });
      }
      const coordinator = getCoordinator();
      hasUserInteractedRef.current = true;
      const opEpoch = coordinator.advanceEpoch();
      let activeEpoch = opEpoch;

      setPresetId(entry.basePresetId);
      setActiveDevPresetKey(entry.key);
      setIsSimulatedNetworkFailure(false);
      setNotifications(entry.notifications);
      setIsLeaderboardEmpty(Boolean(entry.simulateEmptyLeaderboard));
      setIsEventsEmpty(Boolean(entry.simulateEmptyEvents));
      setIsLoading(true);
      setNetworkError(null);

      try {
        await checkSessionConnectivity(false);
        if (coordinator.getEpoch() !== opEpoch) {
          return;
        }
        activeEpoch = coordinator.resetSession({
          snapshot: entry.snapshot,
          gameStatsBySlug: entry.initialGameStatsOverride ?? {},
          recentActivity: entry.recentActivity,
        });
        setInventoryItems(
          entry.initialInventoryOverride ?? deriveInitialInventory(entry.snapshot)
        );
        hasHydratedRef.current = true;
        if (!entry.snapshot.isAuthenticated) {
          persistGuestLogoutMarker();
          lastPersistedSignatureRef.current = "__guest__";
        } else {
          lastPersistedSignatureRef.current = null;
        }
      } finally {
        if (coordinator.getEpoch() === activeEpoch) {
          hasHydratedRef.current = true;
          setIsLoading(false);
        }
      }
    },
    [getCoordinator]
  );

  const applyAuthSession = useCallback(
    (
      nextSnapshot: PlayerSessionSnapshot,
      nextPresetId: string = "authenticated"
    ) => {
      if (nextSnapshot.isAuthenticated) {
        assertValidPlayerCharacterTeam(nextSnapshot.player, {
          requireAssignment: true,
        });
      }
      hasUserInteractedRef.current = true;
      hasHydratedRef.current = true;
      const coordinator = getCoordinator();
      coordinator.advanceEpoch();

      const targetNamespace = deriveSessionNamespace(nextSnapshot, nextPresetId);

      if (
        nextSnapshot.isAuthenticated &&
        nextPresetId === "authenticated" &&
        nextSnapshot.hasCompletedOnboarding &&
        targetNamespace
      ) {
        const restored = loadAndRecoverNamespace(
          targetNamespace,
          new Date().toISOString()
        );
        if (restored.found) {
          const restoredPlayer = restored.state.snapshot.player
            ? {
                ...restored.state.snapshot.player,
                email:
                  restored.state.snapshot.player.email ??
                  nextSnapshot.player?.email,
              }
            : null;
          setPresetId(restored.meta.presetId);
          setActiveDevPresetKey(restored.meta.activeDevPresetKey);
          setIsSimulatedNetworkFailure(false);
          coordinator.resetSession({
            snapshot: {
              ...restored.state.snapshot,
              player: restoredPlayer,
            },
            attempts: restored.state.attempts,
            gameStatsBySlug: restored.state.gameStatsBySlug,
            recentActivity: restored.state.recentActivity,
          });
          setInventoryItems(restored.meta.inventoryItems);
          setNotifications(restored.meta.notifications);
          setIsLeaderboardEmpty(restored.meta.isLeaderboardEmpty);
          setIsEventsEmpty(restored.meta.isEventsEmpty);
          setNetworkError(null);
          // Always ensure persistence flushes so ACTIVE_SESSION_NAMESPACE_KEY flips back from guest marker.
          lastPersistedSignatureRef.current = null;
          setIsLoading(false);
          return;
        }
      }

      if (
        nextSnapshot.isAuthenticated &&
        !nextSnapshot.hasCompletedOnboarding &&
        targetNamespace
      ) {
        removeSessionNamespace(targetNamespace);
      }

      setPresetId(nextPresetId);
      setActiveDevPresetKey(nextPresetId);
      setIsSimulatedNetworkFailure(false);
      coordinator.resetSession({
        snapshot: nextSnapshot,
        attempts: [],
        gameStatsBySlug: {},
        recentActivity: [],
      });
      setInventoryItems(deriveInitialInventory(nextSnapshot));
      setNotifications([]);
      setIsLeaderboardEmpty(false);
      setIsEventsEmpty(false);
      setNetworkError(null);
      if (!nextSnapshot.isAuthenticated) {
        persistGuestLogoutMarker();
        lastPersistedSignatureRef.current = "__guest__";
      } else {
        lastPersistedSignatureRef.current = null;
      }
      setIsLoading(false);
    },
    [getCoordinator]
  );

  const completeMockOnboarding = useCallback(
    (nextSnapshot: PlayerSessionSnapshot) => {
      assertValidPlayerCharacterTeam(nextSnapshot.player, {
        requireAssignment: true,
      });
      hasUserInteractedRef.current = true;
      hasHydratedRef.current = true;
      const coordinator = getCoordinator();
      const previousNamespace = deriveSessionNamespace(
        coordinator.getState().snapshot,
        activeDevPresetKey
      );
      const nextNamespace = deriveSessionNamespace(nextSnapshot, "authenticated");
      if (previousNamespace && previousNamespace !== nextNamespace) {
        removeSessionNamespace(previousNamespace);
      }

      coordinator.advanceEpoch();
      setPresetId("authenticated");
      setActiveDevPresetKey("authenticated");
      setIsSimulatedNetworkFailure(false);
      coordinator.resetSession({
        snapshot: nextSnapshot,
        attempts: [],
        gameStatsBySlug: {},
        recentActivity: [
          {
            id: "act-onboarded",
            category: "team",
            title: "Player Pass Created",
            detail: "Started at Level 0 with Open Access to all mini-games.",
            timeLabel: "Just now",
          },
        ],
      });
      setInventoryItems([]);
      setNotifications([
        {
          id: "notif-onboarded",
          title: "Level 0 Player Pass Active",
          detail:
            "Play any mini-game right away, or scan the Level 0 campus QR to unlock Level 1 & Official Competition Points.",
          timeLabel: "Just now",
          tone: "info",
        },
      ]);
      setIsLeaderboardEmpty(false);
      setIsEventsEmpty(false);
      setNetworkError(null);
      lastPersistedSignatureRef.current = null;
      setIsLoading(false);
    },
    [getCoordinator, activeDevPresetKey]
  );

  const logoutMockSession = useCallback(() => {
    hasUserInteractedRef.current = true;
    hasHydratedRef.current = true;
    const coordinator = getCoordinator();
    coordinator.advanceEpoch();
    setPresetId("guest");
    setActiveDevPresetKey("guest");
    setIsSimulatedNetworkFailure(false);
    coordinator.resetSession({
      snapshot: SESSION_DEFAULT_SNAPSHOT,
      attempts: [],
      gameStatsBySlug: {},
      recentActivity: [],
    });
    setInventoryItems([]);
    setNotifications([]);
    setIsLeaderboardEmpty(false);
    setIsEventsEmpty(false);
    setNetworkError(null);
    persistGuestLogoutMarker();
    lastPersistedSignatureRef.current = "__guest__";
    setIsLoading(false);
  }, [getCoordinator]);

  const launchGameAttempt = useCallback(
    (gameSlug: string, runMode: GameRunMode): Promise<CoordinatorLaunchOutcome> =>
      getCoordinator().launchGameAttempt(gameSlug, runMode),
    [getCoordinator]
  );

  const completeGameAttempt = useCallback(
    (
      attemptId: string,
      rawScore: number,
      gameTitle?: string
    ): CoordinatorCompleteOutcome =>
      getCoordinator().completeGameAttempt(attemptId, rawScore, gameTitle),
    [getCoordinator]
  );

  const abandonGameAttempt = useCallback(
    (attemptId: string): CoordinatorAbandonOutcome =>
      getCoordinator().abandonGameAttempt(attemptId),
    [getCoordinator]
  );

  const failGameAttempt = useCallback(
    (attemptId: string, errorMessage?: string): CoordinatorFailOutcome =>
      getCoordinator().failGameAttempt(attemptId, errorMessage),
    [getCoordinator]
  );

  const consumeMockCreditForAttempt = useCallback(
    (attemptKey: string): Promise<boolean> =>
      getCoordinator().consumeCreditCompat(attemptKey),
    [getCoordinator]
  );

  const recordMockGameRun = useCallback(
    (
      gameSlug: string,
      gameTitle: string,
      rawRunScore: number,
      runMode: GameRunMode
    ) => {
      getCoordinator().recordRunCompat(gameSlug, gameTitle, rawRunScore, runMode);
    },
    [getCoordinator]
  );

  const applyMockLevelUnlock = useCallback(
    (targetLevel: GlobalLevel): boolean => {
      const outcome = getCoordinator().applyLevelUnlock(targetLevel);
      if (outcome.applied && outcome.notification) {
        const nextNotification = outcome.notification;
        setNotifications((prev) => [nextNotification, ...prev.slice(0, 4)]);
      }
      return outcome.applied;
    },
    [getCoordinator]
  );

  const redeemStoreReward = useCallback(
    async (
      reward: StoreRewardItem,
      method: "redeemable-points" | "real-money-placeholder"
    ): Promise<StorePurchaseResult> => {
      const outcome = await getCoordinator().redeemStoreReward(reward, method);
      if (outcome.result.status === "success" && outcome.newInventoryItem) {
        const addedItem = outcome.newInventoryItem;
        setInventoryItems((prev) => [addedItem, ...prev]);
        if (outcome.notification) {
          const nextNotification = outcome.notification;
          setNotifications((prev) => [nextNotification, ...prev.slice(0, 4)]);
        }
      }
      return outcome.result;
    },
    [getCoordinator]
  );

  const retryLoad = useCallback(() => {
    const coordinator = getCoordinator();
    const recoverDevFailure = isSimulatedNetworkFailure;
    hasUserInteractedRef.current = true;
    const opEpoch = coordinator.advanceEpoch();
    let activeEpoch = opEpoch;

    setIsLoading(true);
    setNetworkError(null);
    setIsSimulatedNetworkFailure(false);

    void checkSessionConnectivity(false)
      .then(() => {
        if (coordinator.getEpoch() !== opEpoch) {
          return undefined;
        }
        if (process.env.NODE_ENV === "development" && recoverDevFailure) {
          return import("@/mock-data/fixtures/devPresets.fixture").then((mod) => {
            if (coordinator.getEpoch() !== opEpoch) {
              return;
            }
            const recovered = mod.DEV_PRESETS["level-3-active"];
            setPresetId(recovered.id);
            setActiveDevPresetKey(recovered.id);
            activeEpoch = coordinator.resetSession({
              snapshot: recovered.snapshot,
              gameStatsBySlug: recovered.initialGameStats ?? {},
              recentActivity: recovered.recentActivity,
            });
            setInventoryItems(
              recovered.initialInventory ??
                deriveInitialInventory(recovered.snapshot)
            );
            setNotifications(recovered.notifications);
          });
        }
        return undefined;
      })
      .finally(() => {
        if (coordinator.getEpoch() === activeEpoch) {
          hasHydratedRef.current = true;
          setIsLoading(false);
        }
      });
  }, [getCoordinator, isSimulatedNetworkFailure]);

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
      snapshot: lifecycleState.snapshot,
      attempts: lifecycleState.attempts,
      inventoryItems,
      gameStatsBySlug: lifecycleState.gameStatsBySlug,
      notifications,
      recentActivity: lifecycleState.recentActivity,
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
      launchGameAttempt,
      completeGameAttempt,
      abandonGameAttempt,
      failGameAttempt,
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
      lifecycleState,
      inventoryItems,
      notifications,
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
      launchGameAttempt,
      completeGameAttempt,
      abandonGameAttempt,
      failGameAttempt,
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
