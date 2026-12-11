import { CreditPips } from "@/components/economy/CreditPips";
import {
  OfficialPointsMark,
  RedeemableCoinMark,
  ShowcaseStarMark,
} from "@/components/ui/Icons";
import styles from "./ScoreChip.module.css";

export type ScoreChipVariant = "official" | "redeemable" | "showcase" | "credits";
export type ScoreChipSize = "sm" | "md" | "lg";

interface ScoreChipProps {
  variant: ScoreChipVariant;
  label: string;
  value: string | number;
  sublabel?: string;
  size?: ScoreChipSize;
  creditCount?: number;
  className?: string;
}

const VARIANT_CLASS_MAP: Record<ScoreChipVariant, string> = {
  official: styles.official,
  redeemable: styles.redeemable,
  showcase: styles.showcase,
  credits: styles.credits,
};

/**
 * Reusable 4-concept Score & Attempt Chip enforcing Yuvaan's economy distinction.
 */
export function ScoreChip({
  variant,
  label,
  value,
  sublabel,
  size = "md",
  creditCount,
  className = "",
}: ScoreChipProps) {
  const iconSize = size === "sm" ? 16 : size === "lg" ? 24 : 20;

  return (
    <div
      className={`${styles.chip} ${styles[size]} ${VARIANT_CLASS_MAP[variant]} ${className}`.trim()}
    >
      <div className={styles.topRow}>
        <span className={styles.symbolWrap} aria-hidden="true">
          {variant === "official" ? (
            <OfficialPointsMark size={iconSize} />
          ) : variant === "redeemable" ? (
            <RedeemableCoinMark size={iconSize} />
          ) : variant === "showcase" ? (
            <ShowcaseStarMark size={iconSize} />
          ) : (
            <span className={styles.creditMiniIcon} />
          )}
        </span>
        <span className={styles.label}>{label}</span>
      </div>

      <div className={styles.valueRow}>
        <strong className={`${styles.value} tnum`}>{value}</strong>
        {variant === "credits" && typeof creditCount === "number" ? (
          <CreditPips count={creditCount} size={size === "lg" ? "md" : "sm"} />
        ) : null}
      </div>

      {sublabel ? <span className={styles.sublabel}>{sublabel}</span> : null}
    </div>
  );
}
