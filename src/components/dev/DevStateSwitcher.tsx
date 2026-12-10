"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { DevPresetId } from "@/types/platform";
import styles from "./DevStateSwitcher.module.css";

const PRESET_LIST = Object.values(DEV_PRESETS);

/**
 * Development-only preset switcher. Mounted exclusively in NODE_ENV === "development".
 * Rendered in normal document flow at the bottom so it never overlaps page controls.
 */
export function DevStateSwitcher() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const { presetId, selectPreset, reducedMotion, toggleReducedMotion, isLoading } =
    useMockSession();

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const hasNoPlatformChrome =
    pathname.startsWith("/auth") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/play");

  return (
    <aside
      className={hasNoPlatformChrome ? styles.barShellNoChrome : styles.barShell}
      aria-label="Development state switcher"
    >
      <div className={styles.bar}>
        <span className={styles.barStatus}>
          DEV: {DEV_PRESETS[presetId].label}
        </span>

        <div className={styles.barActions}>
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
          <div className={styles.panel}>
            <div className={styles.panelHead}>
              <span className={styles.panelTitle}>DEV STATE SWITCHER</span>
              <Button size="sm" variant="ghost" onClick={() => setIsOpen(false)}>
                Close
              </Button>
            </div>

            <div className={styles.presetList}>
              {PRESET_LIST.map((preset) => {
                const active = preset.id === presetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isLoading}
                    className={`${styles.presetBtn} ${active ? styles.presetBtnActive : ""}`}
                    onClick={() => {
                      selectPreset(preset.id as DevPresetId);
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
