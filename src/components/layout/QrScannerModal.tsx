"use client";

import gsap from "gsap";
import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { LevelSeal } from "@/components/economy/LevelSeal";
import { BadgePill, type BadgeTone } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CloseIcon, Icon, LevelIcon, QrScanIcon } from "@/components/ui/Icons";
import { QR_SCANNER_COPY } from "@/constants/qrAndVouchers";
import { getCameraFacingLabel } from "@/lib/cameraQrController";
import {
  formatLevelContextTag,
  formatLevelTitleBadge,
  formatNumber,
} from "@/lib/format";
import { validateQrInput } from "@/lib/qrClassifier";
import {
  useCameraQrScanner,
  type CameraFailureEvent,
} from "@/lib/useCameraQrScanner";
import { useModalAccessibility } from "@/lib/useModalAccessibility";
import { useReducedMotionPreference } from "@/lib/usePrefersReducedMotion";
import {
  evaluateScannedQr,
  getLevelTierMetadata,
  isQrPreviewModeActive,
  probeCampusQrCode,
} from "@/services/sessionService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { GlobalLevel, QrScanResult } from "@/types/platform";
import styles from "./QrScannerModal.module.css";

const QrSimControls =
  process.env.NODE_ENV === "development"
    ? dynamic(() =>
        import("@/components/dev/QrSimControls").then((mod) => mod.QrSimControls)
      )
    : null;

export type ScannerState =
  | "idle"
  | "initialising"
  | "scanning"
  | "processing"
  | "result"
  | "denied"
  | "no-camera"
  | "unsupported"
  | "camera-error";

export type QrInputSource = "camera" | "manual" | "dev-sim";

type ScannerResultView =
  | QrScanResult
  | {
      status: "oversized";
      message: string;
    };

const SAME_PAYLOAD_COOLDOWN_MS = 2500;
const MAX_UNKNOWN_DISPLAY_LENGTH = 64;

function truncatePlainText(value: string, maxLength: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) {
    return clean;
  }
  return `${clean.slice(0, maxLength - 3)}...`;
}

export function QrScannerModal() {
  const { activeDevPresetKey, snapshot, isQrModalOpen } = useMockSession();

  if (!isQrModalOpen) {
    return null;
  }

  return (
    <QrScannerDialog
      key={`${activeDevPresetKey}-${snapshot.player?.id ?? "guest"}`}
    />
  );
}

function QrScannerDialog() {
  const {
    closeQrModal,
    snapshot,
    networkError,
    reducedMotion: sessionReducedMotion,
    applyMockLevelUnlock,
  } = useMockSession();

  const reducedMotion = useReducedMotionPreference(sessionReducedMotion);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const manualInputRef = useRef<HTMLInputElement | null>(null);

  const [scannerState, setScannerState] = useState<ScannerState>("idle");
  const [isInsecureContext, setIsInsecureContext] = useState(false);
  const [cameraFailureMessage, setCameraFailureMessage] = useState<string | null>(
    null
  );
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [resultView, setResultView] = useState<ScannerResultView | null>(null);
  const [unknownRawSnippet, setUnknownRawSnippet] = useState<string | null>(null);

  const scannerStateRef = useRef<ScannerState>("idle");
  const snapshotRef = useRef(snapshot);
  const networkErrorRef = useRef(networkError);
  const isMountedRef = useRef(true);
  const isProcessingRef = useRef(false);
  const attemptIdRef = useRef(0);
  const lastProcessedRef = useRef<{ key: string; timestamp: number } | null>(
    null
  );

  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  useEffect(() => {
    networkErrorRef.current = networkError;
  }, [networkError]);

  const setStateSynced = useCallback((next: ScannerState) => {
    scannerStateRef.current = next;
    setScannerState(next);
  }, []);

  const stopCameraRef = useRef<() => void>(() => {});
  const clearSwitchErrorRef = useRef<() => void>(() => {});

  const handleClose = useCallback(() => {
    isMountedRef.current = false;
    attemptIdRef.current += 1;
    isProcessingRef.current = false;
    stopCameraRef.current();
    setStateSynced("idle");
    setIsInsecureContext(false);
    setCameraFailureMessage(null);
    setIsManualOpen(false);
    setManualCode("");
    setManualError(null);
    setResultView(null);
    setUnknownRawSnippet(null);
    clearSwitchErrorRef.current();
    closeQrModal();
  }, [closeQrModal, setStateSynced]);

  const isProcessing = scannerState === "processing";

  useModalAccessibility({
    isOpen: true,
    containerRef: dialogRef,
    onClose: handleClose,
    disableEscape: isProcessing,
  });

  const processQrInput = useCallback(
    async (
      rawPayload: string,
      source: QrInputSource,
      options?: { simulateError?: boolean }
    ) => {
      if (isProcessingRef.current) {
        return;
      }

      if (source === "camera" && scannerStateRef.current !== "scanning") {
        return;
      }

      const normalizedKey = rawPayload.trim().toUpperCase();
      if (!normalizedKey && !options?.simulateError) {
        if (source === "manual") {
          setManualError(QR_SCANNER_COPY.emptyCodeError);
        }
        return;
      }

      const now = Date.now();
      if (
        source === "camera" &&
        lastProcessedRef.current &&
        lastProcessedRef.current.key === normalizedKey &&
        now - lastProcessedRef.current.timestamp < SAME_PAYLOAD_COOLDOWN_MS
      ) {
        return;
      }

      isProcessingRef.current = true;
      lastProcessedRef.current = { key: normalizedKey, timestamp: now };
      stopCameraRef.current();
      setStateSynced("processing");
      setManualError(null);
      setUnknownRawSnippet(null);
      setResultView(null);

      const attemptId = ++attemptIdRef.current;

      try {
        const shouldSimulateError = options?.simulateError === true;

        if (!shouldSimulateError) {
          const evaluated = evaluateScannedQr(rawPayload);
          if (evaluated.kind === "rejected") {
            if (!isMountedRef.current || attemptId !== attemptIdRef.current) {
              return;
            }
            const rejectedMessage =
              evaluated.reason === "oversized"
                ? QR_SCANNER_COPY.oversizedCodeError
                : QR_SCANNER_COPY.emptyCodeError;
            if (source === "manual") {
              setManualError(rejectedMessage);
              setStateSynced("idle");
              return;
            }
            setResultView({
              status: "oversized",
              message: rejectedMessage,
            });
            setStateSynced("result");
            return;
          }

          if (evaluated.classification.kind === "ticket") {
            if (!isMountedRef.current || attemptId !== attemptIdRef.current) {
              return;
            }
            setResultView({
              status: "event-ticket",
              message: QR_SCANNER_COPY.ticketDetectedMessage,
            });
            setStateSynced("result");
            return;
          }
        }

        const latestSnapshot = snapshotRef.current;
        const outcome = await probeCampusQrCode(
          rawPayload.trim(),
          latestSnapshot,
          shouldSimulateError || Boolean(networkErrorRef.current)
        );

        if (!isMountedRef.current || attemptId !== attemptIdRef.current) {
          return;
        }

        if (outcome.status === "valid-unlock" && outcome.unlockedLevel) {
          const applied = applyMockLevelUnlock(outcome.unlockedLevel);
          if (!applied) {
            setResultView({
              status: "cap-not-reached",
              message:
                "Progression prerequisites changed before this unlock finished. Review your level status and retry.",
            });
            setStateSynced("result");
            return;
          }
          setResultView(outcome);
          setStateSynced("result");
          return;
        }

        if (outcome.status === "invalid") {
          setUnknownRawSnippet(
            truncatePlainText(rawPayload, MAX_UNKNOWN_DISPLAY_LENGTH)
          );
        }

        setResultView(outcome);
        setStateSynced("result");
      } catch (error) {
        if (!isMountedRef.current || attemptId !== attemptIdRef.current) {
          return;
        }
        setResultView({
          status: "scanning-error",
          message:
            error instanceof Error
              ? error.message
              : "Simulated scanning error. Please try again.",
        });
        setStateSynced("result");
      } finally {
        if (attemptId === attemptIdRef.current) {
          isProcessingRef.current = false;
        }
      }
    },
    [applyMockLevelUnlock, setStateSynced]
  );

  const handleCameraStarting = useCallback(() => {
    setIsInsecureContext(false);
    setCameraFailureMessage(null);
    setResultView(null);
    setUnknownRawSnippet(null);
    setStateSynced("initialising");
  }, [setStateSynced]);

  const handleCameraReady = useCallback(() => {
    if (!isMountedRef.current) {
      return;
    }
    setStateSynced("scanning");
  }, [setStateSynced]);

  const handleCameraFailure = useCallback(
    (failure: CameraFailureEvent) => {
      if (!isMountedRef.current) {
        return;
      }
      setIsInsecureContext(Boolean(failure.isInsecureContext));
      setCameraFailureMessage(failure.message);
      setIsManualOpen(true);
      setStateSynced(failure.reason);
    },
    [setStateSynced]
  );

  const handleCameraDecoded = useCallback(
    (rawText: string) => {
      void processQrInput(rawText, "camera");
    },
    [processQrInput]
  );

  const handleVisibilityPaused = useCallback(() => {
    if (!isMountedRef.current) {
      return;
    }
    if (
      scannerStateRef.current === "scanning" ||
      scannerStateRef.current === "initialising"
    ) {
      setStateSynced("idle");
    }
  }, [setStateSynced]);

  const {
    videoRef,
    facingMode,
    switchError,
    clearSwitchError,
    startCamera,
    stopCamera,
    switchCamera,
  } = useCameraQrScanner({
    onDecoded: handleCameraDecoded,
    onCameraReady: handleCameraReady,
    onCameraStarting: handleCameraStarting,
    onCameraFailure: handleCameraFailure,
    onVisibilityPaused: handleVisibilityPaused,
  });

  useEffect(() => {
    stopCameraRef.current = stopCamera;
    clearSwitchErrorRef.current = clearSwitchError;
  }, [stopCamera, clearSwitchError]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      attemptIdRef.current += 1;
    };
  }, []);

  // Keep keyboard focus inside the dialog if an internal transition unmounts the active button.
  useEffect(() => {
    const container = dialogRef.current;
    if (!container) {
      return;
    }
    const active = document.activeElement;
    if (!active || active === document.body || !container.contains(active)) {
      const target = container.querySelector<HTMLElement>(
        "a[href], button:not([disabled]), input:not([disabled])"
      );
      (target ?? container).focus({ preventScroll: true });
    }
  }, [scannerState]);

  useEffect(() => {
    if (reducedMotion || !dialogRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        dialogRef.current,
        { opacity: 0.92 },
        { opacity: 1, duration: 0.12, ease: "power2.out" }
      );
    });

    return () => ctx.revert();
  }, [reducedMotion]);

  const { isAuthenticated, levelInfo } = snapshot;

  // Automatically request rear camera access once when authenticated scanner opens.
  useEffect(() => {
    if (!isAuthenticated) {
      stopCamera();
      return;
    }
    void startCamera();
  }, [isAuthenticated, startCamera, stopCamera]);

  const handleToggleManual = () => {
    if (isManualOpen) {
      setIsManualOpen(false);
      setManualError(null);
      if (
        scannerState === "idle" ||
        scannerState === "denied" ||
        scannerState === "no-camera" ||
        scannerState === "unsupported" ||
        scannerState === "camera-error"
      ) {
        void startCamera();
      }
      return;
    }

    stopCamera();
    clearSwitchError();
    setIsManualOpen(true);
    setManualError(null);
    if (scannerState === "initialising" || scannerState === "scanning") {
      setStateSynced("idle");
    }
  };

  const handleManualSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isProcessing) {
      return;
    }

    const shape = validateQrInput(manualCode);
    if (!shape.valid) {
      setManualError(
        shape.reason === "empty"
          ? QR_SCANNER_COPY.emptyCodeError
          : QR_SCANNER_COPY.oversizedCodeError
      );
      manualInputRef.current?.focus();
      return;
    }

    setManualError(null);
    void processQrInput(shape.trimmed, "manual");
  };

  const handleResetToScan = () => {
    setResultView(null);
    setUnknownRawSnippet(null);
    setManualCode("");
    setManualError(null);
    clearSwitchError();
    void startCamera();
  };

  const nextLevel = Math.min(6, levelInfo.currentLevel + 1) as GlobalLevel;
  const nextTier = getLevelTierMetadata(nextLevel);

  let readinessNote = "";
  if (levelInfo.officialScoreCap === null) {
    readinessNote =
      "Maximum Level 6 reached — Official Competition Points are uncapped.";
  } else if (levelInfo.currentLevel === 0) {
    readinessNote = `Ready to unlock ${formatLevelContextTag(1, nextTier.title)} — scan Level 0 QR.`;
  } else if (levelInfo.isCapReached) {
    readinessNote = `Current cap reached! Ready to scan Level ${levelInfo.currentLevel} QR for ${formatLevelContextTag(nextLevel, nextTier.title)}.`;
  } else {
    readinessNote = `Earn ${formatNumber(levelInfo.remainingCapRoom ?? 0)} more Official Competition Points before scanning Level ${levelInfo.currentLevel} QR for ${formatLevelContextTag(nextLevel, nextTier.title)}.`;
  }

  const isCameraUnavailable =
    scannerState === "denied" ||
    scannerState === "no-camera" ||
    scannerState === "unsupported" ||
    scannerState === "camera-error";

  const showPreviewNotice = isQrPreviewModeActive();

  const unavailableMeta: Record<
    "denied" | "no-camera" | "unsupported" | "camera-error",
    { badge: string; body: string }
  > = {
    denied: {
      badge: QR_SCANNER_COPY.cameraDeniedTitle,
      body: cameraFailureMessage ?? QR_SCANNER_COPY.cameraDeniedMessage,
    },
    "no-camera": {
      badge: QR_SCANNER_COPY.noCameraTitle,
      body: cameraFailureMessage ?? QR_SCANNER_COPY.noCameraMessage,
    },
    unsupported: {
      badge: isInsecureContext
        ? QR_SCANNER_COPY.insecureContextTitle
        : QR_SCANNER_COPY.unsupportedCameraTitle,
      body: cameraFailureMessage ?? QR_SCANNER_COPY.unsupportedCameraMessage,
    },
    "camera-error": {
      badge: QR_SCANNER_COPY.cameraErrorTitle,
      body: cameraFailureMessage ?? QR_SCANNER_COPY.cameraErrorMessage,
    },
  };

  const toneMap: Record<
    ScannerResultView["status"],
    { tone: BadgeTone; label: string }
  > = {
    "valid-unlock": { tone: "success", label: "Unlocked" },
    "cap-not-reached": {
      tone: "warning",
      label: QR_SCANNER_COPY.capRequiredTitle,
    },
    "already-unlocked": {
      tone: "info",
      label: QR_SCANNER_COPY.alreadyUnlockedTitle,
    },
    "event-ticket": {
      tone: "info",
      label: QR_SCANNER_COPY.ticketDetectedTitle,
    },
    oversized: {
      tone: "warning",
      label: QR_SCANNER_COPY.oversizedTitle,
    },
    invalid: { tone: "warning", label: QR_SCANNER_COPY.invalidTitle },
    "scanning-error": { tone: "warning", label: QR_SCANNER_COPY.scanErrorTitle },
  };

  const showVideoSurface =
    scannerState === "initialising" || scannerState === "scanning";

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isProcessing) {
          handleClose();
        }
      }}
    >
      <div className={styles.dialog} ref={dialogRef}>
        <div className={styles.header}>
          <div className={styles.titleWrap}>
            <QrScanIcon
              style={{ width: 20, height: 20, color: "var(--accent-coral)" }}
            />
            <h2 id="qr-modal-title">{QR_SCANNER_COPY.modalTitle}</h2>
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

        {showPreviewNotice ? (
          <div className={styles.previewNotice} role="note">
            <BadgePill tone="info">Preview</BadgePill>
            <span>{QR_SCANNER_COPY.previewNotice}</span>
          </div>
        ) : null}

        {!isAuthenticated ? (
          <div className={styles.guestBox}>
            <BadgePill tone="warning">Sign In Required</BadgePill>
            <p className={styles.hint}>
              Log in to your student pass to unlock global levels on your profile.
              All mini-games and Redeemable Game Points stay Open Access once
              signed in.
            </p>
            <div className={styles.actionRow}>
              <ButtonLink
                href="/auth"
                variant="primary"
                size="md"
                onClick={handleClose}
              >
                Go to Auth Entry
              </ButtonLink>
              <Button variant="secondary" size="md" onClick={handleClose}>
                Close
              </Button>
            </div>
          </div>
        ) : scannerState === "result" &&
          resultView?.status === "valid-unlock" ? (
          <div className={styles.celebrationCard} role="status" aria-live="polite">
            <div className={styles.celebrationBadgeRow}>
              <BadgePill tone="success">
                <LevelIcon style={{ width: 13, height: 13 }} />
                <span>Level {resultView.unlockedLevel} Unlocked!</span>
              </BadgePill>
            </div>

            <div className={styles.celebrationHead}>
              <LevelSeal
                level={resultView.unlockedLevel as GlobalLevel}
                state="unlocked"
                size="md"
                showPrefix
              />
              <h3 className={styles.celebrationTitle}>
                {resultView.unlockedTitle}
              </h3>
            </div>

            <p className={styles.hint}>{resultView.message}</p>

            <div className={styles.capUpdateBox}>
              <span className={styles.capUpdateLabel}>
                Official Competition Points Cap
              </span>
              <strong className={styles.capUpdateValue}>
                {resultView.newCap === null || resultView.newCap === undefined
                  ? "Uncapped Official Points"
                  : `${formatNumber(resultView.previousCap ?? 0)} → ${formatNumber(resultView.newCap)} (Illustrative)`}
              </strong>
              {resultView.newRemainingCapRoom !== null &&
              resultView.newRemainingCapRoom !== undefined ? (
                <span className={styles.capRoomMeta}>
                  {formatNumber(resultView.newRemainingCapRoom)} Official cap room
                  available
                </span>
              ) : null}
            </div>

            <p className={styles.openAccessMeta}>
              Progression updated in your current session. All mini-games and
              Redeemable Game Points continue without locks.
            </p>

            <div className={styles.actionRow}>
              <ButtonLink
                href="/levels"
                variant="primary"
                size="md"
                onClick={handleClose}
              >
                View Levels
              </ButtonLink>
              <ButtonLink
                href="/arena"
                variant="coral"
                size="md"
                onClick={handleClose}
              >
                Play Arena
              </ButtonLink>
              <Button
                variant="secondary"
                size="md"
                onClick={handleResetToScan}
              >
                {QR_SCANNER_COPY.dismissResultLabel}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className={styles.statusSummary}>
              <BadgePill tone="official">
                Current Level: {formatLevelTitleBadge(levelInfo.currentLevel, levelInfo.levelTitle)}
              </BadgePill>
              <p className={styles.readinessText}>{readinessNote}</p>
            </div>

            {showVideoSurface ? (
              <div className={styles.cameraStage}>
                <div className={styles.cameraViewport}>
                  <video
                    ref={videoRef}
                    className={styles.cameraVideo}
                    playsInline
                    muted
                    aria-label="Live QR camera viewfinder"
                  />
                  <div className={styles.reticleOverlay} aria-hidden="true" />
                  {scannerState === "initialising" ? (
                    <div className={styles.cameraOverlayMsg} role="status">
                      {QR_SCANNER_COPY.initialisingMessage}
                    </div>
                  ) : null}
                </div>
                <div className={styles.cameraToolbar}>
                  <div className={styles.cameraMetaGroup}>
                    <span className={styles.cameraModePill}>
                      {getCameraFacingLabel(facingMode)}
                    </span>
                    <span className={styles.cameraStateText}>
                      {scannerState === "initialising"
                        ? "Initialising camera..."
                        : QR_SCANNER_COPY.scanningInstruction}
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={scannerState !== "scanning"}
                    onClick={() => void switchCamera()}
                  >
                    <Icon name="camera-switch" size={16} />
                    <span>
                      {facingMode === "environment"
                        ? QR_SCANNER_COPY.switchToFrontLabel
                        : QR_SCANNER_COPY.switchToBackLabel}
                    </span>
                  </Button>
                </div>
                {switchError ? (
                  <div className={styles.switchAlert} role="alert">
                    {switchError}
                  </div>
                ) : null}
              </div>
            ) : scannerState === "processing" ? (
              <div className={styles.viewfinder} role="status" aria-live="polite">
                <BadgePill tone="info">Processing</BadgePill>
                <p className={styles.readinessText}>
                  {QR_SCANNER_COPY.processingMessage}
                </p>
              </div>
            ) : isCameraUnavailable ? (
              <div
                className={`${styles.viewfinder} ${styles.viewfinderDenied}`}
                role="alert"
              >
                <BadgePill tone="warning">
                  {unavailableMeta[scannerState].badge}
                </BadgePill>
                <p className={styles.hint}>{unavailableMeta[scannerState].body}</p>
                {scannerState !== "unsupported" ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void startCamera()}
                  >
                    {QR_SCANNER_COPY.retryCameraLabel}
                  </Button>
                ) : null}
              </div>
            ) : scannerState === "idle" ? (
              <div className={styles.viewfinder}>
                <p className={styles.hint}>
                  {QR_SCANNER_COPY.viewfinderReadyHint}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void startCamera()}
                >
                  {QR_SCANNER_COPY.startCameraLabel}
                </Button>
              </div>
            ) : null}

            {scannerState === "result" && resultView ? (
              <div className={styles.resultBox} role="status" aria-live="polite">
                <BadgePill tone={toneMap[resultView.status].tone}>
                  {toneMap[resultView.status].label}
                </BadgePill>
                <p className={styles.feedbackText}>{resultView.message}</p>

                {resultView.status === "invalid" && unknownRawSnippet ? (
                  <div className={styles.plainDecodedBox}>
                    <span className={styles.plainDecodedLabel}>
                      Decoded plain text:
                    </span>
                    <code className={styles.plainDecodedCode}>
                      {unknownRawSnippet}
                    </code>
                    <p className={styles.plainDecodedNote}>
                      {QR_SCANNER_COPY.unknownPlainTextNote}
                    </p>
                  </div>
                ) : null}

                <div className={styles.retryRow}>
                  {resultView.status === "event-ticket" ? (
                    <ButtonLink
                      href="/tickets"
                      variant="primary"
                      size="sm"
                      onClick={handleClose}
                    >
                      {QR_SCANNER_COPY.ticketCtaLabel}
                    </ButtonLink>
                  ) : null}
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isProcessing}
                    onClick={handleResetToScan}
                  >
                    {QR_SCANNER_COPY.dismissResultLabel}
                  </Button>
                </div>
              </div>
            ) : null}

            <div className={styles.manualSection}>
              {!isCameraUnavailable ? (
                <div className={styles.manualToggleRow}>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isProcessing}
                    onClick={handleToggleManual}
                    aria-expanded={isManualOpen}
                    aria-controls="qr-manual-entry-panel"
                  >
                    {isManualOpen
                      ? QR_SCANNER_COPY.manualHideLabel
                      : QR_SCANNER_COPY.manualToggleLabel}
                  </Button>
                </div>
              ) : null}

              {isManualOpen ? (
                <form
                  id="qr-manual-entry-panel"
                  className={styles.manualForm}
                  onSubmit={handleManualSubmit}
                  noValidate
                >
                  <label htmlFor="qr-manual-input" className={styles.manualLabel}>
                    {QR_SCANNER_COPY.manualFieldLabel}
                  </label>
                  <div className={styles.manualInputRow}>
                    <input
                      ref={manualInputRef}
                      id="qr-manual-input"
                      type="text"
                      value={manualCode}
                      onChange={(e) => {
                        setManualCode(e.target.value);
                        if (manualError) {
                          setManualError(null);
                        }
                      }}
                      placeholder={QR_SCANNER_COPY.manualFieldPlaceholder}
                      disabled={isProcessing}
                      aria-invalid={Boolean(manualError)}
                      aria-describedby={
                        manualError
                          ? "qr-manual-error qr-manual-future-note"
                          : "qr-manual-future-note"
                      }
                      className={styles.manualInput}
                      autoComplete="off"
                      spellCheck={false}
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={isProcessing}
                    >
                      {isProcessing
                        ? "Checking..."
                        : QR_SCANNER_COPY.manualSubmitLabel}
                    </Button>
                  </div>
                  {manualError ? (
                    <p
                      id="qr-manual-error"
                      className={styles.manualError}
                      role="alert"
                    >
                      {manualError}
                    </p>
                  ) : null}
                  <p id="qr-manual-future-note" className={styles.manualFutureNote}>
                    {QR_SCANNER_COPY.manualFutureNote}
                  </p>
                </form>
              ) : null}
            </div>

            {QrSimControls ? (
              <QrSimControls
                snapshot={snapshot}
                isScanning={isProcessing}
                onSimulateProbe={(payload, forceError) =>
                  void processQrInput(payload, "dev-sim", {
                    simulateError: forceError,
                  })
                }
                onSimulateCameraDenied={() => {
                  stopCamera();
                  setResultView(null);
                  setUnknownRawSnippet(null);
                  setIsInsecureContext(false);
                  setCameraFailureMessage(QR_SCANNER_COPY.cameraDeniedMessage);
                  setIsManualOpen(true);
                  setStateSynced("denied");
                }}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
