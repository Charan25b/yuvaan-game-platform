import { formatNumber } from "@/lib/format";
import type { PlatformStatsSummary } from "@/types/platform";
import styles from "./PlatformStatsStrip.module.css";

export function PlatformStatsStrip({ stats }: { stats: PlatformStatsSummary }) {
  return (
    <section className={styles.strip} aria-label="Platform statistics">
      <div className={styles.metrics}>
        <div className={styles.cell}>
          <span className={styles.label}>Players</span>
          <span className={`${styles.value} tabular-nums`}>
            {formatNumber(stats.registeredPlayers)}
          </span>
        </div>
        <div className={styles.cell}>
          <span className={styles.label}>Games Played</span>
          <span className={`${styles.value} tabular-nums`}>
            {formatNumber(stats.gamesPlayed)}
          </span>
        </div>
        <div className={styles.cell}>
          <span className={styles.label}>Combined Score</span>
          <span className={`${styles.value} tabular-nums`}>
            {formatNumber(stats.combinedPlayerScore)}
          </span>
        </div>
      </div>

      <span className={styles.disclaimer}>{stats.disclaimer}</span>
    </section>
  );
}
