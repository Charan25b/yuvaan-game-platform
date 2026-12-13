import { LevelSeal } from "@/components/economy/LevelSeal";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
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
  let statusTone: "official" | "warning" | "success" | "qr-ready" = "official";

  if (currentLevel === 0) {
    statusLabel = "Level 0 — Scan Level 0 QR for Level 1";
    statusTone = "qr-ready";
  } else if (officialScoreCap === null) {
    statusLabel = "Level 6 — Uncapped Official Scoring";
    statusTone = "success";
  } else if (isCapReached) {
    statusLabel = "Official Cap Reached — Scan Next QR";
    statusTone = "qr-ready";
  }

  return (
    <div className={styles.box}>
      <div className={styles.header}>
        <div className={styles.levelTitle}>
          <LevelSeal
            level={currentLevel}
            state={currentLevel === 0 ? "locked" : "current"}
            size="sm"
          />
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
          Points, while Official Competition Points unlock once you scan the Level 0 campus QR.
        </p>
      ) : (
        <>
          <div className={styles.header}>
            <span className={styles.description}>Official Cap Progress (Illustrative)</span>
            <span className={`${styles.capText} tnum`}>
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
              ? "Official Cap: 0 until Level 0 QR unlocks Level 1"
              : isCapReached
                ? "0 Official cap room remaining"
                : `${formatNumber(remainingCapRoom ?? 0)} Official points room remaining`}
        </span>

        <div className={styles.actions}>
          {onScanQrClick ? (
            <Button
              size="sm"
              variant="coral"
              onClick={onScanQrClick}
              trailingIcon={<Icon name="qr" size={14} />}
            >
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
