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
 * Chamfered-corner Yuvaan Level Seal using clean architectural vector framing.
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
            d="M3 3 H38.5 L53 17.5 V53 H3 Z"
            className={styles.violetRing}
          />
        ) : null}
        <path
          d="M6 6 H37 L50 19 V50 H6 Z"
          className={styles.sealBody}
        />
      </svg>

      <span className={styles.content}>
        {showPrefix ? <span className={styles.prefix}>LVL</span> : null}
        <strong className={`${styles.num} tnum`}>{level}</strong>
      </span>
    </span>
  );
}
