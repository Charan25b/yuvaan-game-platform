import { LevelSeal } from "@/components/economy/LevelSeal";
import type { GlobalLevel } from "@/types/platform";
import styles from "./LevelProgressionRail.module.css";

interface LevelTierSummary {
  level: GlobalLevel;
  title: string;
}

interface LevelProgressionRailProps {
  currentLevel: GlobalLevel;
  tiers: LevelTierSummary[];
}

export function LevelProgressionRail({
  currentLevel,
  tiers,
}: LevelProgressionRailProps) {
  return (
    <div className={styles.levelRail}>
      {tiers.map((tier) => {
        const isUnlocked = tier.level < currentLevel;
        const isCurrent = tier.level === currentLevel;
        const state = isCurrent ? "current" : isUnlocked ? "unlocked" : "locked";
        return (
          <div
            key={tier.level}
            className={`${styles.levelChip} ${
              isUnlocked ? styles.levelChipUnlocked : ""
            } ${isCurrent ? styles.levelChipCurrent : ""}`.trim()}
          >
            <LevelSeal level={tier.level} state={state} size="sm" />
            <div className={styles.levelText}>
              <span className={styles.levelChipNum}>LVL {tier.level}</span>
              <span className={styles.levelChipState}>
                {isCurrent
                  ? "Current"
                  : isUnlocked
                    ? "Unlocked"
                    : "Locked"}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
