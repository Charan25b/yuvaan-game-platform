import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ProgressMeter } from "@/components/ui/ProgressMeter";
import { formatNumber } from "@/lib/format";
import type { LevelCapInfo } from "@/types/platform";
import styles from "./LevelCapMeter.module.css";

interface LevelCapMeterProps {
  levelInfo: LevelCapInfo;
  officialPoints: number;
  onScanQrClick?: () => void;
  hideLevelsLink?: boolean;
}

export function LevelCapMeter({
  levelInfo,
  officialPoints,
  onScanQrClick,
  hideLevelsLink = false,
}: LevelCapMeterProps) {
  const { currentLevel, levelTitle, officialScoreCap, remainingCapRoom, isCapReached } =
    levelInfo;

  let statusLabel = "Official Scoring Active";
  let statusTone: "official" | "warning" | "success" = "official";

  if (currentLevel === 0) {
    statusLabel = "Level 0 — Scan Level 1 QR for Official Points";
    statusTone = "warning";
  } else if (officialScoreCap === null) {
    statusLabel = "Level 6 — Uncapped Official Scoring";
    statusTone = "success";
  } else if (isCapReached) {
    statusLabel = "Official Cap Reached — Scan Next QR";
    statusTone = "warning";
  }

  return (
    <div className={styles.box}>
      <div className={styles.header}>
        <div className={styles.levelTitle}>
          <span className={styles.levelNumber}>LVL {currentLevel}</span>
          <span>{levelTitle}</span>
        </div>
        <BadgePill tone={statusTone}>{statusLabel}</BadgePill>
      </div>

      {officialScoreCap === null ? (
        <p className={styles.description}>
          Official Competition Points have no upper cap at Level 6. Every run counts in full.
        </p>
      ) : currentLevel === 0 ? (
        <p className={styles.description}>
          Open Access active: you can play every mini-game right now to earn Redeemable Game
          Points, while Official Competition Points unlock once you scan a Level 1 campus QR.
        </p>
      ) : (
        <>
          <div className={styles.header}>
            <span className={styles.description}>Official Cap Progress (Illustrative)</span>
            <span className={styles.capText}>
              {formatNumber(officialPoints)} / {formatNumber(officialScoreCap)}
            </span>
          </div>
          <ProgressMeter
            value={officialPoints}
            max={officialScoreCap}
            tone="official"
            label="Official Competition Points cap progress"
          />
        </>
      )}

      <div className={styles.footer}>
        <span>
          {officialScoreCap === null
            ? "Maximum level unlocked"
            : currentLevel === 0
              ? "Official Cap: 0 until Level 1 QR scan"
              : isCapReached
                ? "0 Official cap room remaining"
                : `${formatNumber(remainingCapRoom ?? 0)} Official points room remaining`}
        </span>

        <div className={styles.actions}>
          {onScanQrClick ? (
            <Button size="sm" variant="coral" onClick={onScanQrClick}>
              Scan QR
            </Button>
          ) : null}
          {!hideLevelsLink ? (
            <ButtonLink href="/levels" size="sm" variant="secondary">
              View Levels
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </div>
  );
}
