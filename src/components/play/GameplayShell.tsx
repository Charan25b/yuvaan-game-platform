"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PostGameResults } from "@/components/play/PostGameResults";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
import { StageRenderer } from "@/games/StageRenderer";
import { formatNumber } from "@/lib/format";
import {
  buildRunOutcomeView,
  canAcceptStageTerminalCallback,
  DEFAULT_STAGE_INIT_TIMEOUT_MS,
  sanitizeStageErrorReason,
  STAGE_FAILURE_USER_COPY,
  type CompletedAttemptOutcomeView,
} from "@/services/gamesService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type {
  GameAdapterSpec,
  GameProgressSnapshot,
  GameRunMode,
  MiniGameCatalogItem,
} from "@/types/platform";
import styles from "./GameplayShell.module.css";

type ShellPhase = "prelaunch" | "loading" | "playing" | "paused" | "error" | "results";
type ConfirmAction = "exit" | "restart" | null;
type ShellErrorState = {
  kind: "launch-rejected" | "stage-failed";
  needsAuth: boolean;
  message: string;
} | null;

interface GameplayShellProps {
  game: MiniGameCatalogItem;
  adapterSpec: GameAdapterSpec;
  urlMode?: string;
}

export function GameplayShell({
  game,
  adapterSpec,
  urlMode,
}: GameplayShellProps) {
  const router = useRouter();
  const {
    isLoading,
    presetId,
    snapshot,
    launchGameAttempt,
    completeGameAttempt,
    abandonGameAttempt,
    failGameAttempt,
  } = useMockSession();

  const urlForcedDecorative = urlMode === "decorative";
  const { isAuthenticated, availableCredits, levelInfo } = snapshot;
  const { capabilities } = adapterSpec;

  const [shellPhase, setShellPhase] = useState<ShellPhase>("prelaunch");
  const [activeRunMode, setActiveRunMode] = useState<GameRunMode>("decorative");
  const [runId, setRunId] = useState(0);
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null);
  const [liveScore, setLiveScore] = useState(0);
  const [progress, setProgress] = useState<GameProgressSnapshot | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);
  const [isHangRetried, setIsHangRetried] = useState(false);
  const [errorState, setErrorState] = useState<ShellErrorState>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [runOutcome, setRunOutcome] =
    useState<CompletedAttemptOutcomeView | null>(null);

  const launchLockRef = useRef(false);
  const runIdCounterRef = useRef(0);
  const activeRunIdRef = useRef(0);
  const activeAttemptIdRef = useRef<string | null>(null);
  const completedRunsRef = useRef<Set<number>>(new Set());
  const retiredAttemptIdsRef = useRef<Set<string>>(new Set());
  const prevPresetIdRef = useRef(presetId);
  const abandonAttemptRef = useRef(abandonGameAttempt);

  useEffect(() => {
    abandonAttemptRef.current = abandonGameAttempt;
  }, [abandonGameAttempt]);

  // Best-effort abandonment cleanup when navigating away / unmounting with an active run.
  // Empty dependencies prevent React StrictMode re-mount churn on state transitions while
  // still settling an active launched attempt on actual route unmount (no refunds).
  useEffect(() => {
    const retiredAttempts = retiredAttemptIdsRef.current;
    return () => {
      const danglingAttemptId = activeAttemptIdRef.current;
      if (danglingAttemptId) {
        retiredAttempts.add(danglingAttemptId);
        activeAttemptIdRef.current = null;
        abandonAttemptRef.current(danglingAttemptId);
      }
    };
  }, []);

  // Reset shell gracefully when switching DevStateSwitcher presets during QA.
  useEffect(() => {
    if (prevPresetIdRef.current !== presetId) {
      prevPresetIdRef.current = presetId;
      launchLockRef.current = false;
      activeRunIdRef.current = 0;
      activeAttemptIdRef.current = null;
      completedRunsRef.current.clear();
      retiredAttemptIdsRef.current.clear();
      setIsLaunching(false);
      setIsHangRetried(false);
      setActiveAttemptId(null);
      setErrorState(null);
      setShellPhase("prelaunch");
      setConfirmAction(null);
      setRunOutcome(null);
      setProgress(null);
      setLiveScore(0);
    }
  }, [presetId]);

  let initTimeoutMs =
    adapterSpec.initTimeoutMs ?? DEFAULT_STAGE_INIT_TIMEOUT_MS;
  if (
    process.env.NODE_ENV === "development" &&
    !isHangRetried &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("simulateInitHang") === "1"
  ) {
    initTimeoutMs = 1200;
  }

  // Initialization timeout guard: settles stalled stage runs via failGameAttempt (no refund).
  useEffect(() => {
    if (shellPhase !== "loading" || !activeAttemptId) {
      return;
    }

    const scheduledRunId = runId;
    const scheduledAttemptId = activeAttemptId;

    const timeoutHandle = window.setTimeout(() => {
      if (
        !canAcceptStageTerminalCallback({
          callbackRunId: scheduledRunId,
          callbackAttemptId: scheduledAttemptId,
          activeRunId: activeRunIdRef.current,
          activeAttemptId: activeAttemptIdRef.current,
          completedRunIds: completedRunsRef.current,
          retiredAttemptIds: retiredAttemptIdsRef.current,
        })
      ) {
        return;
      }

      const failOutcome = failGameAttempt(
        scheduledAttemptId,
        "Gameplay initialization timed out."
      );
      retiredAttemptIdsRef.current.add(scheduledAttemptId);
      activeAttemptIdRef.current = null;
      setActiveAttemptId(null);
      setConfirmAction(null);

      if (!failOutcome.ok && failOutcome.existingStatus === "completed") {
        return;
      }

      setErrorState({
        kind: "stage-failed",
        needsAuth: false,
        message: STAGE_FAILURE_USER_COPY.timeoutError,
      });
      setShellPhase("error");
    }, initTimeoutMs);

    return () => {
      window.clearTimeout(timeoutHandle);
    };
  }, [activeAttemptId, failGameAttempt, initTimeoutMs, runId, shellPhase]);

  const canStartCredited =
    isAuthenticated && !urlForcedDecorative && availableCredits > 0;
  const defaultLaunchMode: GameRunMode = canStartCredited ? "credited" : "decorative";
  const nextQrLevel = levelInfo.currentLevel < 6 ? levelInfo.currentLevel : null;

  const handleLaunchRun = useCallback(
    async (
      requestedMode: GameRunMode,
      options: { isRetry?: boolean } = {}
    ) => {
      if (launchLockRef.current) {
        return;
      }

      launchLockRef.current = true;
      setIsLaunching(true);
      setConfirmAction(null);
      setErrorState(null);

      try {
        if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
          if (options.isRetry) {
            window.sessionStorage.setItem("__yuvaan_init_hang_retried", "1");
          } else {
            window.sessionStorage.removeItem("__yuvaan_init_hang_retried");
          }
        }
        setIsHangRetried(Boolean(options.isRetry));

        // Explicitly abandon any currently active launched attempt before starting a
        // replacement attempt (restart), and never proceed if abandonment fails or
        // races with an already-settled attempt.
        const previousAttemptId = activeAttemptIdRef.current;
        if (previousAttemptId) {
          const abandonOutcome = abandonGameAttempt(previousAttemptId);
          retiredAttemptIdsRef.current.add(previousAttemptId);
          activeAttemptIdRef.current = null;
          setActiveAttemptId(null);

          if (!abandonOutcome.ok) {
            setErrorState({
              kind: "launch-rejected",
              needsAuth: false,
              message:
                abandonOutcome.existingStatus === "completed"
                  ? "Your previous run already finished before restart could cancel it."
                  : "Unable to end the previous attempt safely before restarting.",
            });
            setShellPhase("error");
            return;
          }
        }

        const requestedLaunchMode: GameRunMode = urlForcedDecorative
          ? "decorative"
          : requestedMode;

        const launchOutcome = await launchGameAttempt(
          game.slug,
          requestedLaunchMode
        );

        if (!launchOutcome.ok) {
          if (launchOutcome.reason === "launch-in-progress") {
            return;
          }
          setErrorState({
            kind: "launch-rejected",
            needsAuth: launchOutcome.reason === "unauthenticated",
            message:
              launchOutcome.reason === "unauthenticated"
                ? "Sign in with your student account before starting gameplay."
                : launchOutcome.message,
          });
          setRunOutcome(null);
          setShellPhase("error");
          return;
        }

        const nextRunId = runIdCounterRef.current + 1;
        runIdCounterRef.current = nextRunId;
        activeRunIdRef.current = nextRunId;
        activeAttemptIdRef.current = launchOutcome.attemptId;

        setActiveAttemptId(launchOutcome.attemptId);
        setActiveRunMode(launchOutcome.record.runMode);
        setRunId(nextRunId);
        setLiveScore(0);
        setProgress(null);
        setRunOutcome(null);
        setShellPhase("loading");
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "auto" });
        }
      } finally {
        launchLockRef.current = false;
        setIsLaunching(false);
      }
    },
    [abandonGameAttempt, game.slug, launchGameAttempt, urlForcedDecorative]
  );

  const handleConfirmExitToArena = useCallback(() => {
    const currentAttemptId = activeAttemptIdRef.current;
    if (currentAttemptId) {
      const abandonOutcome = abandonGameAttempt(currentAttemptId);
      retiredAttemptIdsRef.current.add(currentAttemptId);
      activeAttemptIdRef.current = null;
      setActiveAttemptId(null);

      if (
        !abandonOutcome.ok &&
        abandonOutcome.reason !== "attempt-already-settled"
      ) {
        setConfirmAction(null);
        setErrorState({
          kind: "launch-rejected",
          needsAuth: false,
          message: "Unable to confirm exit cleanly. Try leaving again.",
        });
        setShellPhase("error");
        return;
      }
    }

    setConfirmAction(null);
    router.push("/arena");
  }, [abandonGameAttempt, router]);

  const handleStageReady = useCallback(() => {
    setShellPhase((prev) => (prev === "loading" ? "playing" : prev));
  }, []);

  const handleScoreUpdate = useCallback((nextScore: number) => {
    if (
      !activeAttemptIdRef.current ||
      completedRunsRef.current.has(activeRunIdRef.current)
    ) {
      return;
    }
    setLiveScore(nextScore);
  }, []);

  const handleProgressUpdate = useCallback((nextProgress: GameProgressSnapshot) => {
    setProgress(nextProgress);
  }, []);

  const handleAttemptGameOver = useCallback(
    (callbackRunId: number, callbackAttemptId: string, rawRunScore: number) => {
      if (
        !canAcceptStageTerminalCallback({
          callbackRunId,
          callbackAttemptId,
          activeRunId: activeRunIdRef.current,
          activeAttemptId: activeAttemptIdRef.current,
          completedRunIds: completedRunsRef.current,
          retiredAttemptIds: retiredAttemptIdsRef.current,
        })
      ) {
        return;
      }

      completedRunsRef.current.add(callbackRunId);
      const settlement = completeGameAttempt(
        callbackAttemptId,
        rawRunScore,
        game.title
      );

      retiredAttemptIdsRef.current.add(callbackAttemptId);
      activeAttemptIdRef.current = null;
      setActiveAttemptId(null);
      setConfirmAction(null);

      if (!settlement.ok) {
        setErrorState({
          kind: "launch-rejected",
          needsAuth: settlement.reason === "unauthenticated",
          message:
            settlement.reason === "invalid-raw-score"
              ? "The finished score could not be verified. No points were awarded."
              : settlement.message,
        });
        setRunOutcome(null);
        setShellPhase("error");
        return;
      }

      setLiveScore(settlement.record.rawScore);
      setRunOutcome(buildRunOutcomeView(settlement.record, settlement.snapshot));
      setShellPhase("results");
    },
    [completeGameAttempt, game.title]
  );

  const handleCurrentStageGameOver = useCallback(
    (rawRunScore: number) => {
      if (!activeAttemptId) {
        return;
      }
      handleAttemptGameOver(runId, activeAttemptId, rawRunScore);
    },
    [activeAttemptId, handleAttemptGameOver, runId]
  );

  const handleAttemptStageError = useCallback(
    (callbackRunId: number, callbackAttemptId: string, rawMessage: string) => {
      if (
        !canAcceptStageTerminalCallback({
          callbackRunId,
          callbackAttemptId,
          activeRunId: activeRunIdRef.current,
          activeAttemptId: activeAttemptIdRef.current,
          completedRunIds: completedRunsRef.current,
          retiredAttemptIds: retiredAttemptIdsRef.current,
        })
      ) {
        return;
      }

      const failOutcome = failGameAttempt(
        callbackAttemptId,
        sanitizeStageErrorReason(rawMessage)
      );

      retiredAttemptIdsRef.current.add(callbackAttemptId);
      activeAttemptIdRef.current = null;
      setActiveAttemptId(null);
      setConfirmAction(null);

      if (!failOutcome.ok && failOutcome.existingStatus === "completed") {
        return;
      }

      setErrorState({
        kind: "stage-failed",
        needsAuth: false,
        message: STAGE_FAILURE_USER_COPY.runtimeError,
      });
      setRunOutcome(null);
      setShellPhase("error");
    },
    [failGameAttempt]
  );

  const handleCurrentStageError = useCallback(
    (rawMessage: string) => {
      if (!activeAttemptId) {
        return;
      }
      handleAttemptStageError(runId, activeAttemptId, rawMessage);
    },
    [activeAttemptId, handleAttemptStageError, runId]
  );

  const handleTogglePause = useCallback(() => {
    if (!capabilities.supportsPause) {
      return;
    }
    setShellPhase((prev) => {
      if (prev === "playing") return "paused";
      if (prev === "paused") return "playing";
      return prev;
    });
  }, [capabilities.supportsPause]);

  const effectivePaused =
    shellPhase === "paused" || confirmAction !== null || shellPhase === "error";

  const isStageActive =
    !isLoading &&
    isAuthenticated &&
    Boolean(activeAttemptId) &&
    (shellPhase === "loading" || shellPhase === "playing" || shellPhase === "paused");

  const nextLaunchMode: GameRunMode =
    isAuthenticated && !urlForcedDecorative && availableCredits > 0
      ? "credited"
      : "decorative";

  let officialLaunchNotice = "";
  if (urlForcedDecorative || availableCredits <= 0) {
    officialLaunchNotice =
      "Free play earns 0 Official Points and 0 Store Points.";
  } else if (levelInfo.currentLevel === 0) {
    officialLaunchNotice =
      "Level 0: 0 Official Points this run (scan Level 0 QR in Arena for Level 1). Store Points active.";
  } else if (levelInfo.isCapReached) {
    officialLaunchNotice = `LVL ${levelInfo.currentLevel} cap reached (scan Level ${nextQrLevel ?? levelInfo.currentLevel} QR in Arena). Store Points active.`;
  } else if (levelInfo.officialScoreCap === null) {
    officialLaunchNotice =
      "Level 6 Uncapped: Credited attempt eligible for Official & Redeemable Points.";
  } else {
    officialLaunchNotice = `LVL ${levelInfo.currentLevel}: ${formatNumber(levelInfo.remainingCapRoom ?? 0)} pts cap room open for Official Competition Points.`;
  }

  return (
    <div className={styles.shell}>
      <header className={styles.hud}>
        <div className={styles.hudLeft}>
          {isStageActive ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmAction("exit")}
            >
              Exit
            </Button>
          ) : (
            <ButtonLink href="/arena" variant="secondary" size="sm">
              Exit to Arena
            </ButtonLink>
          )}

          <div className={styles.titleMeta}>
            <h1 className={styles.gameTitle}>{game.title}</h1>
            <div className={styles.hudPills}>
              {isLoading ? (
                <BadgePill tone="info">Loading Session</BadgePill>
              ) : isAuthenticated ? (
                <>
                  <BadgePill
                    tone={
                      shellPhase === "prelaunch"
                        ? defaultLaunchMode === "credited"
                          ? "official"
                          : "default"
                        : activeRunMode === "credited"
                          ? "official"
                          : "default"
                    }
                  >
                    {(shellPhase === "prelaunch" ? defaultLaunchMode : activeRunMode) ===
                    "credited"
                      ? "Credited Attempt"
                      : "Decorative Mode"}
                  </BadgePill>
                  <BadgePill tone="info">Credits: {availableCredits}</BadgePill>
                </>
              ) : (
                <BadgePill tone="warning">Sign In Required</BadgePill>
              )}
            </div>
          </div>
        </div>

        <div className={styles.hudRight}>
          {isStageActive ? (
            <>
              <div className={styles.metricChip} aria-live="polite">
                <span className={styles.metricLabel}>Score</span>
                <strong className={styles.metricValue}>{formatNumber(liveScore)}</strong>
              </div>

              {capabilities.supportsProgress && progress ? (
                <div className={`${styles.metricChip} ${styles.progressChip}`}>
                  <span className={styles.metricLabel}>
                    {progress.label ?? "Progress"}
                  </span>
                  <strong className={styles.metricValue}>{progress.valueText}</strong>
                </div>
              ) : null}

              {capabilities.supportsMute ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsMuted((prev) => !prev)}
                  aria-pressed={isMuted}
                >
                  <Icon name={isMuted ? "volume-on" : "volume-off"} size={15} />
                  <span>{isMuted ? "Unmute" : "Mute"}</span>
                </Button>
              ) : null}

              {capabilities.supportsPause &&
              (shellPhase === "playing" || shellPhase === "paused") ? (
                <Button variant="secondary" size="sm" onClick={handleTogglePause}>
                  <Icon name={shellPhase === "paused" ? "play" : "pause"} size={15} />
                  <span>{shellPhase === "paused" ? "Resume" : "Pause"}</span>
                </Button>
              ) : null}

              <Button
                variant="destructive"
                size="sm"
                onClick={() => setConfirmAction("restart")}
              >
                Restart
              </Button>
            </>
          ) : null}
        </div>
      </header>

      <main className={styles.mainStage}>
        {isLoading ? (
          <section
            className={styles.centerCard}
            aria-label="Restoring player session"
            aria-busy="true"
          >
            <div className={styles.centerTop}>
              <BadgePill tone="info">Loading</BadgePill>
              <BadgePill tone="info">{adapterSpec.adapterLabel}</BadgePill>
            </div>

            <h2 className={styles.centerTitle}>Restoring Player Session...</h2>

            <p className={styles.centerBody}>
              Checking your saved session before loading {game.title}.
            </p>
          </section>
        ) : !isAuthenticated ? (
          <section className={styles.centerCard} aria-label="Authentication required">
            <div className={styles.centerTop}>
              <BadgePill tone="warning">Account Required</BadgePill>
              <BadgePill tone="info">{adapterSpec.adapterLabel}</BadgePill>
            </div>

            <h2 className={styles.centerTitle}>Sign In Required to Play</h2>

            <p className={styles.centerBody}>
              Sign in with your student account before starting {game.title}. Both
              Credited Attempts and Decorative Mode require authentication.
            </p>

            <div className={styles.centerActions}>
              <ButtonLink href="/auth" variant="primary" size="md">
                Log In to Play
              </ButtonLink>
              <ButtonLink href="/arena" variant="secondary" size="md">
                Return to Arena
              </ButtonLink>
            </div>
          </section>
        ) : null}

        {!isLoading && isAuthenticated && shellPhase === "prelaunch" ? (
          <section className={styles.centerCard} aria-label="Launch run preparation">
            <div className={styles.centerTop}>
              <BadgePill tone="success">Open Access</BadgePill>
              <BadgePill tone="info">{adapterSpec.adapterLabel}</BadgePill>
            </div>

            <h2 className={styles.centerTitle}>
              {urlForcedDecorative
                ? "Decorative Mode (?mode=decorative)"
                : availableCredits <= 0
                  ? "0 Game Credits — Decorative Mode"
                  : "Ready for Credited Attempt"}
            </h2>

            <p className={styles.centerBody}>
              {urlForcedDecorative
                ? "Free Play URL (?mode=decorative): 0 credits used, showcase score only."
                : availableCredits <= 0
                  ? "0 Game Credits left. Free play stays open with showcase score only."
                  : `Uses 1 Game Credit (${availableCredits} available).`}
            </p>

            <div className={styles.eligibilityNote}>{officialLaunchNotice}</div>

            <div className={styles.centerActions}>
              {canStartCredited ? (
                <>
                  <Button
                    variant="primary"
                    size="md"
                    disabled={isLaunching}
                    onClick={() => void handleLaunchRun("credited")}
                  >
                    {isLaunching
                      ? "Starting Attempt..."
                      : "Start Credited Run (1 Credit)"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="md"
                    disabled={isLaunching}
                    onClick={() => void handleLaunchRun("decorative")}
                  >
                    Play Decorative Mode Instead
                  </Button>
                </>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  disabled={isLaunching}
                  onClick={() => void handleLaunchRun("decorative")}
                >
                  {isLaunching ? "Starting..." : "Start Decorative Run"}
                </Button>
              )}

              <ButtonLink href="/arena" variant="secondary" size="md">
                Return to Arena
              </ButtonLink>
            </div>
          </section>
        ) : null}

        {isStageActive ? (
          <div
            className={`${styles.stageSurface} ${
              capabilities.preferredStageMode === "aspect-fit"
                ? styles.stageAspectFit
                : ""
            }`.trim()}
          >
            <StageRenderer
              key={runId}
              adapterSpec={adapterSpec}
              gameSlug={game.slug}
              runId={runId}
              runMode={activeRunMode}
              isPaused={effectivePaused}
              isMuted={isMuted}
              onReady={handleStageReady}
              onScoreUpdate={handleScoreUpdate}
              onProgressUpdate={
                capabilities.supportsProgress ? handleProgressUpdate : undefined
              }
              onGameOver={handleCurrentStageGameOver}
              onError={handleCurrentStageError}
            />

            {shellPhase === "loading" ? (
              <div className={styles.stageOverlay} role="status" aria-live="polite">
                <div className={styles.overlayDialog}>
                  <BadgePill tone="info">Loading</BadgePill>
                  <h3>Preparing Stage...</h3>
                  <p className={styles.overlayBody}>
                    Initializing {adapterSpec.adapterLabel} for {game.title}.
                  </p>
                </div>
              </div>
            ) : null}

            {shellPhase === "paused" && confirmAction === null ? (
              <div className={styles.stageOverlay} role="dialog" aria-modal="true">
                <div className={styles.overlayDialog}>
                  <BadgePill tone="warning">Paused</BadgePill>
                  <h3>Game Paused</h3>
                  <p className={styles.overlayBody}>
                    Stage timer and interactions are suspended until you resume.
                  </p>
                  <div className={styles.overlayActions}>
                    <Button variant="primary" size="md" onClick={handleTogglePause}>
                      Resume
                    </Button>
                    <Button
                      variant="destructive"
                      size="md"
                      onClick={() => setConfirmAction("restart")}
                    >
                      Restart
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => setConfirmAction("exit")}
                    >
                      Exit to Arena
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}

            {confirmAction !== null ? (
              <div className={styles.stageOverlay} role="dialog" aria-modal="true">
                <div className={styles.overlayDialog}>
                  <BadgePill tone="warning">
                    {confirmAction === "exit" ? "Confirm Exit" : "Confirm Restart"}
                  </BadgePill>
                  <h3>
                    {confirmAction === "exit"
                      ? "Leave Current Run?"
                      : "Start a New Attempt?"}
                  </h3>
                  <p className={styles.overlayBody}>
                    {confirmAction === "exit"
                      ? activeRunMode === "credited"
                        ? "Leaving abandons this credited run (its credit will not be refunded) and returns to the Arena."
                        : "Leaving abandons this Decorative run with 0 Showcase Score and returns to the Arena."
                      : nextLaunchMode === "credited"
                        ? `Restarting abandons the current run without a credit refund and starts a fresh run using 1 Credit (${availableCredits} left).`
                        : urlForcedDecorative
                          ? "Restarting abandons the current run and begins a fresh run in Decorative Mode (?mode=decorative)."
                          : "Restarting abandons the current run without a credit refund; 0 Credits left so the next run starts in Decorative Mode."}
                  </p>
                  <div className={styles.overlayActions}>
                    {confirmAction === "exit" ? (
                      <Button
                        variant="destructive"
                        size="md"
                        onClick={handleConfirmExitToArena}
                      >
                        Leave to Arena
                      </Button>
                    ) : (
                      <Button
                        variant="destructive"
                        size="md"
                        isLoading={isLaunching}
                        onClick={() => void handleLaunchRun(nextLaunchMode)}
                      >
                        {isLaunching
                          ? "Starting..."
                          : nextLaunchMode === "credited"
                            ? "Restart (Uses 1 Credit)"
                            : "Restart (Decorative Mode)"}
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => setConfirmAction(null)}
                    >
                      Keep Playing
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {!isLoading && isAuthenticated && shellPhase === "error" && errorState ? (
          <section className={styles.centerCard} role="alert">
            <div className={styles.centerTop}>
              <BadgePill tone="warning">
                {errorState.kind === "launch-rejected"
                  ? "Unable to Start Run"
                  : "Attempt Ended Early"}
              </BadgePill>
              <BadgePill tone="default">Credits Remaining: {availableCredits}</BadgePill>
            </div>
            <h2 className={styles.centerTitle}>
              {errorState.kind === "launch-rejected"
                ? "Attempt Not Started"
                : "Unable to Complete Attempt"}
            </h2>
            <p className={styles.centerBody}>{errorState.message}</p>
            <div className={styles.centerActions}>
              {errorState.kind === "launch-rejected" ? (
                <>
                  {errorState.needsAuth ? (
                    <ButtonLink href="/auth" variant="primary" size="md">
                      Log In to Play
                    </ButtonLink>
                  ) : (
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => {
                        setErrorState(null);
                        setShellPhase("prelaunch");
                      }}
                    >
                      Back to Launch
                    </Button>
                  )}
                  <ButtonLink href="/arena" variant="secondary" size="md">
                    Return to Arena
                  </ButtonLink>
                </>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="md"
                    isLoading={isLaunching}
                    onClick={() =>
                      void handleLaunchRun(nextLaunchMode, { isRetry: true })
                    }
                  >
                    {isLaunching
                      ? "Starting New Attempt..."
                      : nextLaunchMode === "credited"
                        ? "Retry (Uses 1 Credit)"
                        : "Retry in Decorative Mode"}
                  </Button>
                  {canStartCredited ? (
                    <Button
                      variant="ghost"
                      size="md"
                      disabled={isLaunching}
                      onClick={() =>
                        void handleLaunchRun("decorative", { isRetry: true })
                      }
                    >
                      Retry in Decorative Mode
                    </Button>
                  ) : null}
                  <ButtonLink href="/arena" variant="secondary" size="md">
                    Return to Arena
                  </ButtonLink>
                </>
              )}
            </div>
          </section>
        ) : null}

        {!isLoading && isAuthenticated && shellPhase === "results" && runOutcome ? (
          <PostGameResults
            gameTitle={game.title}
            outcome={runOutcome}
            urlForcedDecorative={urlForcedDecorative}
            isAuthenticated={isAuthenticated}
            availableCredits={availableCredits}
            isLaunchingReplay={isLaunching}
            onPlayAgain={(mode) => void handleLaunchRun(mode)}
          />
        ) : null}
      </main>
    </div>
  );
}
