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
        const isUnlocked = tier.level <= currentLevel;
        const isCurrent = tier.level === currentLevel;
        return (
          <div
            key={tier.level}
            className={`${styles.levelChip} ${
              isUnlocked ? styles.levelChipUnlocked : ""
            } ${isCurrent ? styles.levelChipCurrent : ""}`.trim()}
          >
            <span className={styles.levelChipNum}>LVL {tier.level}</span>
            <span className={styles.levelChipState}>
              {isCurrent
                ? "Current Tier"
                : isUnlocked
                  ? "Unlocked"
                  : "Locked"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
