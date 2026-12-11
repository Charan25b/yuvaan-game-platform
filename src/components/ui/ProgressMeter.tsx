import styles from "./ProgressMeter.module.css";

interface ProgressMeterProps {
  value: number;
  max: number;
  tone?: "official" | "primary" | "redeemable";
  label: string;
}

const SEGMENT_COUNT = 10;

export function ProgressMeter({
  value,
  max,
  tone = "official",
  label,
}: ProgressMeterProps) {
  const safeMax = max > 0 ? max : 1;
  const clampedPercent = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));
  const isComplete = clampedPercent >= 100;

  return (
    <div
      className={`${styles.track} ${isComplete ? styles.complete : ""}`.trim()}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
    >
      {Array.from({ length: SEGMENT_COUNT }, (_, idx) => {
        const segmentStart = idx * 10;
        const segmentFill = Math.max(
          0,
          Math.min(100, (clampedPercent - segmentStart) * 10)
        );
        return (
          <div key={idx} className={styles.segment} aria-hidden="true">
            <div
              className={`${styles.fill} ${styles[tone]}`}
              style={{ width: `${segmentFill}%` }}
            />
          </div>
        );
      })}
    </div>
  );
}
