"use client";

import { Button } from "@/components/ui/Button";
import { buildMockQuestSamplePayload } from "@/lib/qrClassifier";
import type { GlobalLevel, PlayerSessionSnapshot } from "@/types/platform";
import styles from "./QrSimControls.module.css";

interface QrSimControlsProps {
  snapshot: PlayerSessionSnapshot;
  isScanning: boolean;
  onSimulateProbe: (payload: string, forceError?: boolean) => void;
  onSimulateCameraDenied: () => void;
}

/**
 * Strictly development-only QR simulation controls.
 * Loaded dynamically only when NODE_ENV === "development" so production student bundles exclude it.
 */
export function QrSimControls({
  snapshot,
  isScanning,
  onSimulateProbe,
  onSimulateCameraDenied,
}: QrSimControlsProps) {
  const { currentLevel, isCapReached } = snapshot.levelInfo;
  const nextLevel = Math.min(6, currentLevel + 1) as GlobalLevel;
  const targetQrPayload = buildMockQuestSamplePayload(currentLevel);
  const previousUnlockedQrPayload =
    currentLevel > 0
      ? buildMockQuestSamplePayload((currentLevel - 1) as GlobalLevel)
      : null;

  const validActionLabel =
    currentLevel === 6
      ? "Simulate Level 5 QR (Already Max)"
      : currentLevel === 0 || isCapReached
        ? `Simulate Valid Level ${currentLevel} QR (Unlocks LVL ${nextLevel})`
        : `Simulate Level ${currentLevel} QR (Tests Cap Guard)`;

  return (
    <div className={styles.box} aria-label="Development QR outcome simulator">
      <div className={styles.header}>
        <span className={styles.devBadge}>DEV ONLY · MOCK QR OUTCOMES</span>
        <span className={styles.hint}>Excluded from production builds</span>
      </div>

      <div className={styles.grid}>
        <Button
          variant="primary"
          size="sm"
          fullWidth
          disabled={isScanning}
          onClick={() => onSimulateProbe(targetQrPayload)}
        >
          {isScanning ? "Simulating Scan..." : validActionLabel}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          fullWidth
          disabled={isScanning || previousUnlockedQrPayload === null}
          onClick={() => {
            if (previousUnlockedQrPayload) {
              onSimulateProbe(previousUnlockedQrPayload);
            }
          }}
        >
          Simulate Already-Unlocked QR
        </Button>

        <Button
          variant="secondary"
          size="sm"
          fullWidth
          disabled={isScanning}
          onClick={() => onSimulateProbe("YVN27-FIN-8951")}
        >
          Simulate Event Ticket Ref (YVN27)
        </Button>

        <Button
          variant="ghost"
          size="sm"
          fullWidth
          disabled={isScanning}
          onClick={() => onSimulateProbe("UNKNOWN-QR")}
        >
          Simulate Invalid QR
        </Button>

        <Button
          variant="ghost"
          size="sm"
          fullWidth
          disabled={isScanning}
          onClick={() => onSimulateProbe("http://a.co/q")}
        >
          Simulate URL QR (Plain Text)
        </Button>

        <Button
          variant="ghost"
          size="sm"
          fullWidth
          disabled={isScanning}
          onClick={() => onSimulateProbe("OVERSIZED-QR-CODE-15")}
        >
          Simulate Oversized QR (&gt;14)
        </Button>

        <Button
          variant="ghost"
          size="sm"
          fullWidth
          disabled={isScanning}
          onClick={onSimulateCameraDenied}
        >
          Simulate Camera Permission Denied
        </Button>

        <Button
          variant="ghost"
          size="sm"
          fullWidth
          disabled={isScanning}
          onClick={() => onSimulateProbe("SCAN-ERR", true)}
        >
          Simulate Scanning Error
        </Button>
      </div>
    </div>
  );
}
