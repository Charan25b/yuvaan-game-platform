import styles from "./CreditPips.module.css";

interface CreditPipsProps {
  count: number;
  maxPips?: number;
  size?: "sm" | "md";
  caption?: string;
}

/**
 * Neutral Ink square pips distinguishing playable Game Credits from Official/Redeemable Points.
 */
export function CreditPips({
  count,
  maxPips = 5,
  size = "sm",
  caption,
}: CreditPipsProps) {
  const safeCount = Math.max(0, count);
  const filledPips = Math.min(safeCount, maxPips);

  return (
    <div
      className={`${styles.wrap} ${size === "md" ? styles.md : styles.sm}`}
      aria-label={`${safeCount} ${safeCount === 1 ? "Game Credit" : "Game Credits"}`}
    >
      <div className={styles.pips} aria-hidden="true">
        {Array.from({ length: maxPips }, (_, idx) => (
          <span
            key={idx}
            className={`${styles.pip} ${idx < filledPips ? styles.pipFilled : ""}`.trim()}
          />
        ))}
      </div>
      {caption ? <span className={styles.caption}>{caption}</span> : null}
    </div>
  );
}
