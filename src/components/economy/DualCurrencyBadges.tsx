import Link from "next/link";
import { OfficialShieldIcon, RedeemableGemIcon } from "@/components/ui/Icons";
import type { CurrencyBalances } from "@/types/platform";
import styles from "./DualCurrencyBadges.module.css";

interface DualCurrencyBadgesProps {
  balances: CurrencyBalances;
  mode?: "compact" | "cards";
}

export function DualCurrencyBadges({
  balances,
  mode = "compact",
}: DualCurrencyBadgesProps) {
  if (mode === "cards") {
    return (
      <div className={styles.grid}>
        <div className={`${styles.statCard} ${styles.statCardOfficial}`}>
          <div className={styles.statHeader}>
            <OfficialShieldIcon className={styles.icon} />
            <span>Official Competition Points</span>
          </div>
          <div className={`${styles.statValue} tabular-nums`}>
            {balances.officialPoints.toLocaleString()}
          </div>
          <p className={styles.statHint}>
            Governs Individual &amp; Faction ranks. Capped by your unlocked Campus QR Level.
          </p>
        </div>

        <Link href="/store" className={`${styles.statCard} ${styles.statCardRedeemable}`}>
          <div className={styles.statHeader}>
            <RedeemableGemIcon className={styles.icon} />
            <span>Redeemable Game Points</span>
          </div>
          <div className={`${styles.statValue} tabular-nums`}>
            {balances.redeemablePoints.toLocaleString()}
          </div>
          <p className={styles.statHint}>
            Earned by playing mini-games at any level. Spend in the Game Store.
          </p>
        </Link>
      </div>
    );
  }

  return (
    <div className={`${styles.container} ${styles.compact}`}>
      <Link
        href="/levels"
        className={`${styles.pill} ${styles.official}`}
        title="Official Competition Points (separate from Redeemable Store Points)"
        aria-label={`Official Competition Points: ${balances.officialPoints}`}
      >
        <OfficialShieldIcon className={styles.icon} />
        <span className={styles.value}>{balances.officialPoints.toLocaleString()}</span>
        <span className={styles.label}>Official</span>
      </Link>

      <Link
        href="/store"
        className={`${styles.pill} ${styles.redeemable}`}
        title="Redeemable Game Points (Store currency)"
        aria-label={`Redeemable Game Points: ${balances.redeemablePoints}`}
      >
        <RedeemableGemIcon className={styles.icon} />
        <span className={styles.value}>{balances.redeemablePoints.toLocaleString()}</span>
        <span className={styles.label}>Store</span>
      </Link>
    </div>
  );
}
