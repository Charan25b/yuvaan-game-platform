import styles from "./ProgressMeter.module.css";

interface ProgressMeterProps {
  value: number;
  max: number;
  tone?: "official" | "primary" | "redeemable";
  label: string;
}

export function ProgressMeter({
  value,
  max,
  tone = "official",
  label,
}: ProgressMeterProps) {
  const safeMax = max > 0 ? max : 1;
  const clampedPercent = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div
      className={styles.track}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
    >
      <div className={`${styles.fill} ${styles[tone]}`} style={{ width: `${clampedPercent}%` }} />
    </div>
  );
}
