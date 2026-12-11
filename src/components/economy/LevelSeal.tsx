import type { GlobalLevel } from "@/types/platform";
import styles from "./LevelSeal.module.css";

export type LevelSealState = "locked" | "unlocked" | "current" | "qr-ready";
export type LevelSealSize = "sm" | "md" | "lg";

interface LevelSealProps {
  level: GlobalLevel;
  state: LevelSealState;
  size?: LevelSealSize;
  showPrefix?: boolean;
  className?: string;
}

const STATE_CLASS_MAP: Record<LevelSealState, string> = {
  locked: styles.locked,
  unlocked: styles.unlocked,
  current: styles.current,
  "qr-ready": styles.qrReady,
};

/**
 * Chamfered-corner Yuvaan Level Seal using inline vector framing so borders never clip.
 */
export function LevelSeal({
  level,
  state,
  size = "md",
  showPrefix = false,
  className = "",
}: LevelSealProps) {
  return (
    <span
      className={`${styles.seal} ${styles[size]} ${STATE_CLASS_MAP[state]} ${className}`.trim()}
      aria-label={`Level ${level} (${state.replace("-", " ")})`}
    >
      <svg
        viewBox="0 0 56 56"
        className={styles.frameSvg}
        aria-hidden="true"
      >
        {state === "current" ? (
          <path
            d="M2.5 2.5 H38.5 L53.5 17.5 V53.5 H2.5 Z"
            className={styles.violetRing}
          />
        ) : null}
        <path
          d="M5 5 H37 L51 19 V51 H5 Z"
          className={styles.sealBody}
        />
      </svg>

      {state === "current" && size !== "sm" ? (
        <span className={styles.currentTab} aria-hidden="true">
          NOW
        </span>
      ) : null}
      {state === "qr-ready" && size !== "sm" ? (
        <span className={styles.readyTab} aria-hidden="true">
          QR
        </span>
      ) : null}

      <span className={styles.content}>
        {showPrefix ? <span className={styles.prefix}>LVL</span> : null}
        <strong className={`${styles.num} tnum`}>{level}</strong>
      </span>
    </span>
  );
}
