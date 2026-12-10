"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import { fetchMockSessionSnapshot } from "@/mock-data/mockClient";
import type {
  ActivityNotification,
  DevPresetId,
  PlayerSessionSnapshot,
  RecentActivityItem,
} from "@/types/platform";

interface MockSessionContextValue {
  presetId: DevPresetId;
  snapshot: PlayerSessionSnapshot;
  notifications: ActivityNotification[];
  recentActivity: RecentActivityItem[];
  isLoading: boolean;
  networkError: string | null;
  isQrModalOpen: boolean;
  isNotificationsOpen: boolean;
  reducedMotion: boolean;
  selectPreset: (nextPreset: DevPresetId) => void;
  applyAuthSession: (
    nextSnapshot: PlayerSessionSnapshot,
    nextPresetId?: DevPresetId
  ) => void;
  completeMockOnboarding: (nextSnapshot: PlayerSessionSnapshot) => void;
  logoutMockSession: () => void;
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
  const [snapshot, setSnapshot] = useState<PlayerSessionSnapshot>(
    DEV_PRESETS[DEFAULT_PRESET].snapshot
  );
  const [notifications, setNotifications] = useState<ActivityNotification[]>(
    DEV_PRESETS[DEFAULT_PRESET].notifications
  );
  const [recentActivity, setRecentActivity] = useState<RecentActivityItem[]>(
    DEV_PRESETS[DEFAULT_PRESET].recentActivity
  );
  const [isLoading, setIsLoading] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? "true" : "false";
  }, [reducedMotion]);

  const loadPreset = useCallback(async (targetId: DevPresetId, bypassSimulatedFail = false) => {
    setPresetId(targetId);
    setNotifications(DEV_PRESETS[targetId].notifications);
    setRecentActivity(DEV_PRESETS[targetId].recentActivity);
    setIsLoading(true);
    setNetworkError(null);

    try {
      const nextSnapshot = await fetchMockSessionSnapshot(
        targetId,
        bypassSimulatedFail ? false : DEV_PRESETS[targetId].simulateNetworkFailure
      );
      setSnapshot(nextSnapshot);
    } catch (error) {
      setSnapshot(DEV_PRESETS[targetId].snapshot);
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

  const applyAuthSession = useCallback(
    (nextSnapshot: PlayerSessionSnapshot, nextPresetId: DevPresetId = "level-3-active") => {
      setPresetId(nextPresetId);
      setSnapshot(nextSnapshot);
      setNotifications(DEV_PRESETS[nextPresetId].notifications);
      setRecentActivity(
        nextSnapshot.hasCompletedOnboarding
          ? DEV_PRESETS[nextPresetId].recentActivity
          : []
      );
      setNetworkError(null);
    },
    []
  );

  const completeMockOnboarding = useCallback((nextSnapshot: PlayerSessionSnapshot) => {
    setPresetId("level-0-explorer");
    setSnapshot(nextSnapshot);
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
    setNetworkError(null);
  }, []);

  const logoutMockSession = useCallback(() => {
    setPresetId("logged-out");
    setSnapshot(DEV_PRESETS["logged-out"].snapshot);
    setNotifications([]);
    setRecentActivity([]);
    setNetworkError(null);
  }, []);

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
      snapshot,
      notifications,
      recentActivity,
      isLoading,
      networkError,
      isQrModalOpen,
      isNotificationsOpen,
      reducedMotion,
      selectPreset,
      applyAuthSession,
      completeMockOnboarding,
      logoutMockSession,
      retryLoad,
      openQrModal,
      closeQrModal,
      toggleNotifications,
      closeNotifications,
      toggleReducedMotion,
    }),
    [
      presetId,
      snapshot,
      notifications,
      recentActivity,
      isLoading,
      networkError,
      isQrModalOpen,
      isNotificationsOpen,
      reducedMotion,
      selectPreset,
      applyAuthSession,
      completeMockOnboarding,
      logoutMockSession,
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
