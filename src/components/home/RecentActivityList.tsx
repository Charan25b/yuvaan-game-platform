import { BadgePill, type BadgeTone } from "@/components/ui/BadgePill";
import type { RecentActivityItem } from "@/types/platform";
import styles from "./RecentActivityList.module.css";

const CATEGORY_META: Record<
  RecentActivityItem["category"],
  { label: string; tone: BadgeTone }
> = {
  game: { label: "Arena", tone: "info" },
  qr: { label: "Level QR", tone: "official" },
  team: { label: "Team", tone: "success" },
  store: { label: "Store", tone: "redeemable" },
};

export function RecentActivityList({ items }: { items: RecentActivityItem[] }) {
  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        No recent quest activity yet. Play a mini-game or scan a campus QR to start.
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {items.map((item) => {
        const meta = CATEGORY_META[item.category];
        return (
          <article key={item.id} className={styles.item}>
            <div className={styles.main}>
              <div className={styles.titleRow}>
                <BadgePill tone={meta.tone}>{meta.label}</BadgePill>
                <span className={styles.title}>{item.title}</span>
              </div>
              <p className={styles.detail}>{item.detail}</p>
            </div>
            <span className={styles.time}>{item.timeLabel}</span>
          </article>
        );
      })}
    </div>
  );
}
