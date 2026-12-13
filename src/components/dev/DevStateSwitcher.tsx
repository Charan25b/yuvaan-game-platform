"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useModalAccessibility } from "@/lib/useModalAccessibility";
import { DEV_LEADERBOARD_PRESETS } from "@/mock-data/fixtures/devLeaderboardPresets.fixture";
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type {
  DevLeaderboardPresetEntry,
  DevPresetEntry,
} from "@/types/platform";
import styles from "./DevStateSwitcher.module.css";

interface UnifiedDevPresetItem {
  key: string;
  label: string;
  description: string;
  kind: "core" | "leaderboard";
  coreEntry?: DevPresetEntry;
  leaderboardEntry?: DevLeaderboardPresetEntry;
}

const PRESET_LIST: UnifiedDevPresetItem[] = [
  ...Object.values(DEV_PRESETS).map((preset) => ({
    key: preset.id,
    label: preset.label,
    description: preset.description,
    kind: "core" as const,
    coreEntry: preset,
  })),
  ...DEV_LEADERBOARD_PRESETS.map((entry) => ({
    key: entry.key,
    label: entry.label,
    description: entry.description,
    kind: "leaderboard" as const,
    leaderboardEntry: entry,
  })),
];

/**
 * Development-only preset switcher. Mounted exclusively in NODE_ENV === "development".
 * Rendered in normal document flow at the bottom so it never overlaps page controls.
 */
export function DevStateSwitcher() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const {
    activeDevPresetKey,
    applyDevCorePreset,
    applyDevLeaderboardPreset,
    reducedMotion,
    toggleReducedMotion,
    isLoading,
  } = useMockSession();

  useModalAccessibility({
    isOpen,
    containerRef: panelRef,
    onClose: () => setIsOpen(false),
  });

  const hasNoPlatformChrome =
    pathname.startsWith("/auth") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/play");

  const activePresetLabel = isLoading
    ? "Restoring..."
    : (PRESET_LIST.find((item) => item.key === activeDevPresetKey)?.label ??
      activeDevPresetKey);

  return (
    <aside
      className={hasNoPlatformChrome ? styles.barShellNoChrome : styles.barShell}
      aria-label="Development state switcher"
    >
      <div className={styles.bar}>
        <span className={styles.barStatus}>DEV: {activePresetLabel}</span>

        <div className={styles.barActions}>
          <Link
            href="/dev/design-system"
            className={styles.devPreviewLink}
          >
            UI Specimen
          </Link>
          <Button size="sm" variant="secondary" onClick={toggleReducedMotion}>
            Motion: {reducedMotion ? "Reduced" : "Full"}
          </Button>
          <Button size="sm" variant="primary" onClick={() => setIsOpen(true)}>
            Switch State
          </Button>
        </div>
      </div>

      {isOpen ? (
        <div
          className={styles.backdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Select development mock preset"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <div className={styles.panel} ref={panelRef}>
            <div className={styles.panelHead}>
              <span className={styles.panelTitle}>DEV STATE SWITCHER</span>
              <Button size="sm" variant="ghost" onClick={() => setIsOpen(false)}>
                Close
              </Button>
            </div>

            <div className={styles.presetList}>
              {PRESET_LIST.map((preset) => {
                const active = preset.key === activeDevPresetKey;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    disabled={isLoading}
                    className={`${styles.presetBtn} ${active ? styles.presetBtnActive : ""}`}
                    onClick={() => {
                      if (preset.kind === "core" && preset.coreEntry) {
                        void applyDevCorePreset(preset.coreEntry);
                      } else if (preset.leaderboardEntry) {
                        void applyDevLeaderboardPreset(preset.leaderboardEntry);
                      }
                      setIsOpen(false);
                    }}
                  >
                    <strong>{preset.label}</strong>
                    <span className={styles.presetDesc}>{preset.description}</span>
                  </button>
                );
              })}
            </div>

            <div className={styles.divider} />

            <Button size="sm" variant="secondary" fullWidth onClick={toggleReducedMotion}>
              Reduced Motion: {reducedMotion ? "ON" : "OFF"}
            </Button>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
