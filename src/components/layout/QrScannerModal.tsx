"use client";

import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button } from "@/components/ui/Button";
import { CloseIcon, QrScanIcon } from "@/components/ui/Icons";
import { simulateMockQrProbe } from "@/mock-data/mockClient";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./QrScannerModal.module.css";

export function QrScannerModal() {
  const {
    isQrModalOpen,
    closeQrModal,
    snapshot,
    networkError,
    reducedMotion,
  } = useMockSession();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "warning" | "info";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isQrModalOpen || reducedMotion || !dialogRef.current) {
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
  }, [isQrModalOpen, reducedMotion]);

  if (!isQrModalOpen) {
    return null;
  }

  const runSimulatedScan = async (payload: string) => {
    if (isScanning) {
      return;
    }

    setIsScanning(true);
    setFeedback(null);

    try {
      const outcome = await simulateMockQrProbe(payload, Boolean(networkError));
      setFeedback({
        tone:
          outcome.status === "valid"
            ? "success"
            : outcome.status === "already-unlocked"
              ? "info"
              : "warning",
        message: outcome.message,
      });
    } catch (error) {
      setFeedback({
        tone: "warning",
        message:
          error instanceof Error
            ? error.message
            : "Simulated connection issue while checking QR.",
      });
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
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
            onClick={closeQrModal}
            aria-label="Close QR Scanner"
          >
            <CloseIcon style={{ width: 18, height: 18 }} />
          </button>
        </div>

        <div className={styles.viewfinder}>
          <BadgePill tone="official">
            Current Global Level: LVL {snapshot.levelInfo.currentLevel}
          </BadgePill>
          <p className={styles.hint}>
            Phase 1 global scanner entry point verified. Live camera scanning arrives in Phase 5.
          </p>
        </div>

        <div className={styles.simActions}>
          <Button
            variant="primary"
            fullWidth
            disabled={isScanning}
            onClick={() => void runSimulatedScan("YUVAAN-LVL-4")}
          >
            {isScanning ? "Simulating Scan..." : "Simulate Valid QR (Level 4)"}
          </Button>
          <Button
            variant="secondary"
            fullWidth
            disabled={isScanning}
            onClick={() => void runSimulatedScan("YUVAAN-LVL-1")}
          >
            Simulate Already-Unlocked QR
          </Button>
          <Button
            variant="ghost"
            fullWidth
            disabled={isScanning}
            onClick={() => void runSimulatedScan("INVALID-CODE")}
          >
            Simulate Invalid QR
          </Button>
        </div>

        {feedback ? (
          <div className={styles.resultBox} role="status">
            <BadgePill tone={feedback.tone}>Simulation</BadgePill>
            <p style={{ marginTop: "0.45rem" }}>{feedback.message}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
