"use client";

import gsap from "gsap";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { BadgePill, type BadgeTone } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CloseIcon, LevelIcon, QrScanIcon } from "@/components/ui/Icons";
import { formatNumber } from "@/lib/format";
import { getIllustrativeLevelTier } from "@/mock-data/fixtures/levels.fixture";
import { simulateMockQrProbe } from "@/mock-data/mockClient";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { GlobalLevel, QrScanResult } from "@/types/platform";
import styles from "./QrScannerModal.module.css";

const QrSimControls =
  process.env.NODE_ENV === "development"
    ? dynamic(() =>
        import("@/components/dev/QrSimControls").then((mod) => mod.QrSimControls)
      )
    : null;

type ViewfinderMode = "ready" | "camera-denied";

export function QrScannerModal() {
  const { presetId, isQrModalOpen } = useMockSession();

  if (!isQrModalOpen) {
    return null;
  }

  return <QrScannerDialog key={presetId} />;
}

function QrScannerDialog() {
  const {
    closeQrModal,
    snapshot,
    networkError,
    reducedMotion,
    applyMockLevelUnlock,
  } = useMockSession();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [viewfinderMode, setViewfinderMode] = useState<ViewfinderMode>("ready");
  const [feedback, setFeedback] = useState<{
    tone: BadgeTone;
    label: string;
    message: string;
    canRetry?: boolean;
  } | null>(null);
  const [celebration, setCelebration] = useState<QrScanResult | null>(null);

  const handleClose = useCallback(() => {
    setViewfinderMode("ready");
    setFeedback(null);
    setCelebration(null);
    setIsScanning(false);
    closeQrModal();
  }, [closeQrModal]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  useEffect(() => {
    if (reducedMotion || !dialogRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        dialogRef.current,
        { y: 18, opacity: 0, scale: 0.97 },
        { y: 0, opacity: 1, scale: 1, duration: 0.22, ease: "power2.out" }
      );
    });

    return () => ctx.revert();
  }, [reducedMotion]);

  const runSimulatedScan = async (payload: string, forceError = false) => {
    if (isScanning) {
      return;
    }

    setIsScanning(true);
    setViewfinderMode("ready");
    setFeedback(null);

    try {
      const outcome = await simulateMockQrProbe(
        payload,
        snapshot,
        forceError || Boolean(networkError)
      );

      if (outcome.status === "valid-unlock" && outcome.unlockedLevel) {
        const applied = applyMockLevelUnlock(outcome.unlockedLevel);
        if (applied) {
          setCelebration(outcome);
          return;
        }
      }

      const toneMap: Record<QrScanResult["status"], { tone: BadgeTone; label: string }> = {
        "valid-unlock": { tone: "success", label: "Unlocked" },
        "cap-not-reached": { tone: "warning", label: "Cap Required First" },
        "already-unlocked": { tone: "info", label: "Already Unlocked" },
        invalid: { tone: "warning", label: "Invalid QR" },
        "scanning-error": { tone: "warning", label: "Scanning Error" },
      };

      const meta = toneMap[outcome.status];
      setFeedback({
        tone: meta.tone,
        label: meta.label,
        message: outcome.message,
        canRetry: outcome.status === "scanning-error",
      });
    } catch (error) {
      setFeedback({
        tone: "warning",
        label: "Scanning Error",
        message:
          error instanceof Error
            ? error.message
            : "Simulated scanning error. Please try again.",
        canRetry: true,
      });
    } finally {
      setIsScanning(false);
    }
  };

  const { isAuthenticated, levelInfo } = snapshot;
  const nextLevel = Math.min(6, levelInfo.currentLevel + 1) as GlobalLevel;
  const nextTier = getIllustrativeLevelTier(nextLevel);

  let readinessNote = "";
  if (levelInfo.officialScoreCap === null) {
    readinessNote = "Maximum Level 6 reached — Official Competition Points are uncapped.";
  } else if (levelInfo.currentLevel === 0) {
    readinessNote = `Ready to unlock LVL 1 (${nextTier.title}) via campus QR.`;
  } else if (levelInfo.isCapReached) {
    readinessNote = `Current cap reached! Ready to scan LVL ${nextLevel} (${nextTier.title}) QR.`;
  } else {
    readinessNote = `Earn ${formatNumber(levelInfo.remainingCapRoom ?? 0)} more Official Competition Points to unlock LVL ${nextLevel} (${nextTier.title}).`;
  }

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className={styles.dialog} ref={dialogRef}>
        <div className={styles.header}>
          <div className={styles.titleWrap}>
            <QrScanIcon style={{ width: 20, height: 20, color: "var(--accent-coral)" }} />
            <h2 id="qr-modal-title">Campus QR Scanner</h2>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label="Close QR Scanner"
          >
            <CloseIcon style={{ width: 18, height: 18 }} />
          </button>
        </div>

        {!isAuthenticated ? (
          <div className={styles.guestBox}>
            <BadgePill tone="warning">Sign In Required</BadgePill>
            <p className={styles.hint}>
              Log in to your student pass to unlock global levels on your profile. All mini-games
              and Redeemable Game Points stay Open Access once signed in.
            </p>
            <div className={styles.actionRow}>
              <ButtonLink href="/auth" variant="primary" size="md" onClick={handleClose}>
                Go to Auth Entry
              </ButtonLink>
              <Button variant="secondary" size="md" onClick={handleClose}>
                Close
              </Button>
            </div>
          </div>
        ) : celebration ? (
          <div className={styles.celebrationCard} role="status" aria-live="polite">
            <div className={styles.celebrationBadgeRow}>
              <BadgePill tone="success">
                <LevelIcon style={{ width: 13, height: 13 }} />
                <span>Level {celebration.unlockedLevel} Unlocked!</span>
              </BadgePill>
            </div>

            <div className={styles.celebrationHead}>
              <span className={styles.celebrationLevel}>
                LVL {celebration.unlockedLevel}
              </span>
              <h3 className={styles.celebrationTitle}>{celebration.unlockedTitle}</h3>
            </div>

            <p className={styles.hint}>{celebration.message}</p>

            <div className={styles.capUpdateBox}>
              <span className={styles.capUpdateLabel}>Official Competition Points Cap</span>
              <strong className={styles.capUpdateValue}>
                {celebration.newCap === null || celebration.newCap === undefined
                  ? "Uncapped Official Points"
                  : `${formatNumber(celebration.previousCap ?? 0)} → ${formatNumber(celebration.newCap)} (Illustrative)`}
              </strong>
              {celebration.newRemainingCapRoom !== null &&
              celebration.newRemainingCapRoom !== undefined ? (
                <span className={styles.capRoomMeta}>
                  {formatNumber(celebration.newRemainingCapRoom)} Official cap room available
                </span>
              ) : null}
            </div>

            <p className={styles.openAccessMeta}>
              Permanent unlock saved on your mock profile. All mini-games and Redeemable Game
              Points continue without locks.
            </p>

            <div className={styles.actionRow}>
              <ButtonLink href="/levels" variant="primary" size="md" onClick={handleClose}>
                View Levels
              </ButtonLink>
              <ButtonLink href="/arena" variant="coral" size="md" onClick={handleClose}>
                Play Arena
              </ButtonLink>
              <Button variant="secondary" size="md" onClick={handleClose}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <>
            {viewfinderMode === "camera-denied" ? (
              <div className={`${styles.viewfinder} ${styles.viewfinderDenied}`} role="alert">
                <BadgePill tone="warning">Camera Permission Denied</BadgePill>
                <p className={styles.hint}>
                  Camera access is blocked in this browser. Enable camera permission in site
                  settings to scan physical campus QR codes.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setViewfinderMode("ready");
                    setFeedback(null);
                  }}
                >
                  Retry Camera Access
                </Button>
              </div>
            ) : (
              <div className={styles.viewfinder}>
                <BadgePill tone="official">
                  Current Level: LVL {levelInfo.currentLevel} — {levelInfo.levelTitle}
                </BadgePill>
                <p className={styles.readinessText}>{readinessNote}</p>
                <p className={styles.hint}>
                  Simulated campus QR viewfinder (live camera scanning &amp; backend QR validation
                  connect later).
                </p>
              </div>
            )}

            {feedback ? (
              <div className={styles.resultBox} role="status">
                <BadgePill tone={feedback.tone}>{feedback.label}</BadgePill>
                <p className={styles.feedbackText}>{feedback.message}</p>
                {feedback.canRetry ? (
                  <div className={styles.retryRow}>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isScanning}
                      onClick={() => setFeedback(null)}
                    >
                      Dismiss &amp; Retry
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {QrSimControls ? (
              <QrSimControls
                snapshot={snapshot}
                isScanning={isScanning}
                onSimulateProbe={(payload, forceError) =>
                  void runSimulatedScan(payload, forceError)
                }
                onSimulateCameraDenied={() => {
                  setFeedback(null);
                  setViewfinderMode("camera-denied");
                }}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
