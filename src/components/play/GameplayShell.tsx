"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PostGameResults } from "@/components/play/PostGameResults";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
import { StageRenderer } from "@/games/StageRenderer";
import { formatNumber } from "@/lib/format";
import {
  buildRunOutcomeView,
  DEFAULT_STAGE_INIT_TIMEOUT_MS,
} from "@/services/gamesService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type {
  GameAdapterSpec,
  GameProgressSnapshot,
  GameRunMode,
  MiniGameCatalogItem,
  MockRunOutcomeSummary,
} from "@/types/platform";
import styles from "./GameplayShell.module.css";

type ShellPhase = "prelaunch" | "loading" | "playing" | "paused" | "error" | "results";
type ConfirmAction = "exit" | "restart" | null;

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
  const {
    presetId,
    snapshot,
    consumeMockCreditForAttempt,
    recordMockGameRun,
  } = useMockSession();

  const urlForcedDecorative = urlMode === "decorative";
  const { isAuthenticated, availableCredits, levelInfo } = snapshot;
  const { capabilities } = adapterSpec;

  const [shellPhase, setShellPhase] = useState<ShellPhase>("prelaunch");
  const [activeRunMode, setActiveRunMode] = useState<GameRunMode>("decorative");
  const [runId, setRunId] = useState(0);
  const [retryToken, setRetryToken] = useState(0);
  const [liveScore, setLiveScore] = useState(0);
  const [progress, setProgress] = useState<GameProgressSnapshot | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [runOutcome, setRunOutcome] = useState<MockRunOutcomeSummary | null>(null);

  const launchLockRef = useRef(false);
  const runIdCounterRef = useRef(0);
  const completedRunsRef = useRef<Set<number>>(new Set());
  const prevPresetIdRef = useRef(presetId);

  // Reset shell gracefully when switching DevStateSwitcher presets during QA.
  useEffect(() => {
    if (prevPresetIdRef.current !== presetId) {
      prevPresetIdRef.current = presetId;
      launchLockRef.current = false;
      setIsLaunching(false);
      setShellPhase("prelaunch");
      setConfirmAction(null);
      setErrorMessage(null);
      setRunOutcome(null);
      setProgress(null);
      setLiveScore(0);
    }
  }, [presetId]);

  let initTimeoutMs =
    adapterSpec.initTimeoutMs ?? DEFAULT_STAGE_INIT_TIMEOUT_MS;
  if (
    process.env.NODE_ENV === "development" &&
    retryToken === 0 &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("simulateInitHang") === "1"
  ) {
    initTimeoutMs = 1200;
  }

  // Initialization timeout guard: prevents infinite loading if an external adapter stalls.
  useEffect(() => {
    if (shellPhase !== "loading") {
      return;
    }

    const timeoutHandle = window.setTimeout(() => {
      setConfirmAction(null);
      setErrorMessage(
        `Game stage took longer than ${Math.max(1, Math.round(initTimeoutMs / 1000))}s to initialize. No extra credit was used—retry loading the stage or return to the Arena.`
      );
      setShellPhase("error");
    }, initTimeoutMs);

    return () => {
      window.clearTimeout(timeoutHandle);
    };
  }, [initTimeoutMs, retryToken, runId, shellPhase]);

  const canStartCredited =
    isAuthenticated && !urlForcedDecorative && availableCredits > 0;
  const defaultLaunchMode: GameRunMode = canStartCredited ? "credited" : "decorative";
  const nextQrLevel =
    levelInfo.currentLevel === 0 ? 1 : Math.min(6, levelInfo.currentLevel + 1);

  const handleLaunchRun = useCallback(
    async (requestedMode: GameRunMode) => {
      if (launchLockRef.current) {
        return;
      }

      launchLockRef.current = true;
      setIsLaunching(true);
      setConfirmAction(null);
      setErrorMessage(null);

      try {
        if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
          window.sessionStorage.removeItem("__yuvaan_init_hang_retried");
        }
        const allowCredited =
          snapshot.isAuthenticated &&
          !urlForcedDecorative &&
          snapshot.availableCredits > 0;
        const effectiveMode: GameRunMode =
          requestedMode === "credited" && allowCredited ? "credited" : "decorative";

        const nextRunId = runIdCounterRef.current + 1;
        runIdCounterRef.current = nextRunId;

        if (effectiveMode === "credited") {
          const attemptKey = `${game.slug}-run-${nextRunId}-${Date.now()}`;
          const consumed = await consumeMockCreditForAttempt(attemptKey);
          if (!consumed) {
            setErrorMessage(
              "Unable to start a credited attempt—verify sign-in status and remaining Game Credits."
            );
            setShellPhase("error");
            return;
          }
        }

        setActiveRunMode(effectiveMode);
        setRunId(nextRunId);
        setRetryToken(0);
        setLiveScore(0);
        setProgress(null);
        setRunOutcome(null);
        setShellPhase("loading");
      } finally {
        launchLockRef.current = false;
        setIsLaunching(false);
      }
    },
    [
      consumeMockCreditForAttempt,
      game.slug,
      snapshot.availableCredits,
      snapshot.isAuthenticated,
      urlForcedDecorative,
    ]
  );

  const handleStageReady = useCallback(() => {
    setShellPhase((prev) => (prev === "loading" ? "playing" : prev));
  }, []);

  const handleScoreUpdate = useCallback((nextScore: number) => {
    setLiveScore(nextScore);
  }, []);

  const handleProgressUpdate = useCallback((nextProgress: GameProgressSnapshot) => {
    setProgress(nextProgress);
  }, []);

  const handleGameOver = useCallback(
    (rawRunScore: number) => {
      if (completedRunsRef.current.has(runId)) {
        return;
      }
      completedRunsRef.current.add(runId);
      setLiveScore(rawRunScore);
      setConfirmAction(null);
      recordMockGameRun(game.slug, game.title, rawRunScore, activeRunMode);
      setRunOutcome(buildRunOutcomeView(snapshot, rawRunScore, activeRunMode));
      setShellPhase("results");
    },
    [activeRunMode, game.slug, game.title, recordMockGameRun, runId, snapshot]
  );

  const handleStageError = useCallback((message: string) => {
    setConfirmAction(null);
    setErrorMessage(message);
    setShellPhase("error");
  }, []);

  const handleRetryStage = useCallback(() => {
    if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
      window.sessionStorage.setItem("__yuvaan_init_hang_retried", "1");
    }
    setErrorMessage(null);
    setProgress(null);
    setLiveScore(0);
    setRetryToken((prev) => prev + 1);
    setShellPhase("loading");
  }, []);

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
    shellPhase === "loading" || shellPhase === "playing" || shellPhase === "paused";

  const nextRestartMode: GameRunMode =
    isAuthenticated && !urlForcedDecorative && availableCredits > 0
      ? "credited"
      : "decorative";

  let officialLaunchNotice = "";
  if (!isAuthenticated) {
    officialLaunchNotice =
      "Guest Preview: Official & Redeemable Points require logging in.";
  } else if (urlForcedDecorative || availableCredits <= 0) {
    officialLaunchNotice =
      "Decorative Mode earns 0 Official Competition Points and 0 Redeemable Game Points.";
  } else if (levelInfo.currentLevel === 0) {
    officialLaunchNotice =
      "Level 0: 0 Official Competition Points this run (return to Arena to scan Level 1 QR). Redeemable Game Points still active.";
  } else if (levelInfo.isCapReached) {
    officialLaunchNotice = `LVL ${levelInfo.currentLevel} cap reached (0 Official pts room left — scan Level ${nextQrLevel} QR in Arena). Redeemable Game Points still active.`;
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
        {shellPhase === "prelaunch" ? (
          <section className={styles.centerCard} aria-label="Launch run preparation">
            <div className={styles.centerTop}>
              <BadgePill tone="success">Open Access</BadgePill>
              <BadgePill tone="info">{adapterSpec.adapterLabel}</BadgePill>
            </div>

            <h2 className={styles.centerTitle}>
              {!isAuthenticated
                ? "Sign In Required for Credited Play"
                : urlForcedDecorative
                  ? "Decorative Mode (?mode=decorative)"
                  : availableCredits <= 0
                    ? "0 Game Credits — Decorative Mode"
                    : "Ready for Credited Attempt"}
            </h2>

            <p className={styles.centerBody}>
              {!isAuthenticated
                ? "Logged-out players cannot start credited attempts. Sign in to spend Game Credits and earn points, or open a Decorative preview run."
                : urlForcedDecorative
                  ? "Opened from a Decorative URL. Starting this run consumes 0 Game Credits and earns 0 Official or Redeemable Points."
                  : availableCredits <= 0
                    ? "You currently have 0 Game Credits. Mini-games stay accessible in Decorative Mode with 0 Official and 0 Redeemable Points."
                    : `Starting this attempt consumes exactly 1 Game Credit (currently ${availableCredits} available).`}
            </p>

            <div className={styles.eligibilityNote}>{officialLaunchNotice}</div>

            <div className={styles.centerActions}>
              {!isAuthenticated ? (
                <>
                  <ButtonLink href="/auth" variant="primary" size="md">
                    Log In to Play
                  </ButtonLink>
                  <Button
                    variant="secondary"
                    size="md"
                    disabled={isLaunching}
                    onClick={() => void handleLaunchRun("decorative")}
                  >
                    {isLaunching ? "Preparing..." : "Start Decorative Preview"}
                  </Button>
                </>
              ) : canStartCredited ? (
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
              key={`${runId}-${retryToken}`}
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
              onGameOver={handleGameOver}
              onError={handleStageError}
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
                        ? "Exiting forfeits your current credited attempt and returns to the Arena."
                        : "Leave this Decorative Mode run and return to the Arena."
                      : nextRestartMode === "credited"
                        ? `Restarting forfeits this run and starts a new credited attempt using 1 Credit (${availableCredits} remaining).`
                        : !isAuthenticated
                          ? "Restarting forfeits this run and launches a new Guest Decorative preview."
                          : urlForcedDecorative
                            ? "Restarting in Decorative Mode (?mode=decorative) — uses 0 Credits."
                            : "You have 0 Game Credits remaining — the next attempt starts in Decorative Mode."}
                  </p>
                  <div className={styles.overlayActions}>
                    {confirmAction === "exit" ? (
                      <ButtonLink href="/arena" variant="destructive" size="md">
                        Leave to Arena
                      </ButtonLink>
                    ) : (
                      <Button
                        variant="destructive"
                        size="md"
                        isLoading={isLaunching}
                        onClick={() => void handleLaunchRun(nextRestartMode)}
                      >
                        {isLaunching
                          ? "Starting..."
                          : nextRestartMode === "credited"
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

        {shellPhase === "error" ? (
          <section className={styles.centerCard} role="alert">
            <div className={styles.centerTop}>
              <BadgePill tone="warning">Stage Error</BadgePill>
              <BadgePill tone="default">No Extra Credit Used</BadgePill>
            </div>
            <h2 className={styles.centerTitle}>Unable to Run Stage</h2>
            <p className={styles.centerBody}>
              {errorMessage ?? "The stage encountered an unexpected mock runtime error."}
            </p>
            <div className={styles.centerActions}>
              <Button variant="primary" size="md" onClick={handleRetryStage}>
                Retry Stage
              </Button>
              <ButtonLink href="/arena" variant="secondary" size="md">
                Return to Arena
              </ButtonLink>
            </div>
          </section>
        ) : null}

        {shellPhase === "results" && runOutcome ? (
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
