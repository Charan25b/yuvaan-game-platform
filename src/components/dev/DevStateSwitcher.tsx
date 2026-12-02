"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { DevPresetId } from "@/types/platform";
import styles from "./DevStateSwitcher.module.css";

const PRESET_LIST = Object.values(DEV_PRESETS);

/**
 * Development-only preset switcher. Mounted exclusively in NODE_ENV === "development".
 */
export function DevStateSwitcher() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const { presetId, selectPreset, reducedMotion, toggleReducedMotion, isLoading } =
    useMockSession();

  const hasNoMobileDock =
    pathname.startsWith("/auth") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/play");

  return (
    <aside
      className={`${styles.wrapper} ${hasNoMobileDock ? styles.wrapperNoDock : ""}`.trim()}
      aria-label="Development state switcher"
    >
      {isOpen ? (
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>DEV STATE SWITCHER</span>
            <Button size="sm" variant="ghost" onClick={() => setIsOpen(false)}>
              Hide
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
                  onClick={() => selectPreset(preset.id as DevPresetId)}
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
      ) : (
        <button
          type="button"
          className={styles.trigger}
          onClick={() => setIsOpen(true)}
          title={`DEV: ${DEV_PRESETS[presetId].label}`}
        >
          DEV: {DEV_PRESETS[presetId].label}
        </button>
      )}
    </aside>
  );
}
