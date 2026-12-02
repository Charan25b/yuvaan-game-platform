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
} from "@/types/platform";

interface MockSessionContextValue {
  presetId: DevPresetId;
  snapshot: PlayerSessionSnapshot;
  notifications: ActivityNotification[];
  isLoading: boolean;
  networkError: string | null;
  isQrModalOpen: boolean;
  isNotificationsOpen: boolean;
  reducedMotion: boolean;
  selectPreset: (nextPreset: DevPresetId) => void;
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

  const retryLoad = useCallback(() => {
    void loadPreset(presetId, true);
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
      isLoading,
      networkError,
      isQrModalOpen,
      isNotificationsOpen,
      reducedMotion,
      selectPreset,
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
      isLoading,
      networkError,
      isQrModalOpen,
      isNotificationsOpen,
      reducedMotion,
      selectPreset,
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
