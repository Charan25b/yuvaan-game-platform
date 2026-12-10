import Link from "next/link";
import { BadgePill } from "@/components/ui/BadgePill";
import type { LiveCompetitionBannerData } from "@/types/platform";
import styles from "./LiveCompetitionBanner.module.css";

interface LiveCompetitionBannerProps {
  banner: LiveCompetitionBannerData;
}

export function LiveCompetitionBanner({ banner }: LiveCompetitionBannerProps) {
  return (
    <aside className={styles.banner} aria-label="Final Live Competition notice">
      <div className={styles.content}>
        <div className={styles.headRow}>
          <BadgePill tone="info">{banner.badgeLabel}</BadgePill>
          <span className={styles.title}>{banner.title}</span>
        </div>
        <p className={styles.summary}>{banner.summary}</p>
      </div>
      <Link href="/rules#competition" className={styles.link}>
        Competition Rules →
      </Link>
    </aside>
  );
}
