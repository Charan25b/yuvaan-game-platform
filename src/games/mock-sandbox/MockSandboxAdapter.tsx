"use client";

import { useEffect, useRef, useState } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button } from "@/components/ui/Button";
import { formatNumber } from "@/lib/format";
import type { GameStageProps } from "@/types/platform";
import styles from "./MockSandboxAdapter.module.css";

/**
 * Isolated temporary test adapter used strictly to verify GameplayShell lifecycle,
 * capabilities, pause/mute signals, optional progress updates, and error recovery.
 * Intentionally contains zero real game mechanics.
 */
export function MockSandboxAdapter({
  gameSlug,
  runId,
  runMode,
  isPaused,
  isMuted,
  onReady,
  onScoreUpdate,
  onProgressUpdate,
  onGameOver,
  onError,
}: GameStageProps) {
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [stepCount, setStepCount] = useState(0);
  const [isReady, setIsReady] = useState(false);

  const onReadyRef = useRef(onReady);
  const onScoreUpdateRef = useRef(onScoreUpdate);
  const onProgressUpdateRef = useRef(onProgressUpdate);

  useEffect(() => {
    onReadyRef.current = onReady;
    onScoreUpdateRef.current = onScoreUpdate;
    onProgressUpdateRef.current = onProgressUpdate;
  }, [onReady, onScoreUpdate, onProgressUpdate]);

  // Simulate async stage setup and notify shell once ready (supports dev-only timeout simulation).
  useEffect(() => {
    if (
      process.env.NODE_ENV === "development" &&
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("simulateInitHang") === "1" &&
      window.sessionStorage.getItem("__yuvaan_init_hang_retried") !== "1"
    ) {
      return;
    }

    const readyTimer = window.setTimeout(() => {
      setIsReady(true);
      onScoreUpdateRef.current(0);
      onReadyRef.current();
    }, 220);

    return () => {
      window.clearTimeout(readyTimer);
    };
  }, [runId]);

  useEffect(() => {
    if (!isReady) {
      return;
    }
    onProgressUpdateRef.current?.({
      label: "Mock Elapsed",
      valueText: `${elapsedSeconds}s • Step ${stepCount}`,
    });
  }, [elapsedSeconds, stepCount, isReady]);

  // Optional timer/progress tick demonstrating shell pause propagation.
  useEffect(() => {
    if (!isReady || isPaused) {
      return;
    }

    const tick = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      window.clearInterval(tick);
    };
  }, [isPaused, isReady]);

  const addScore = (delta: number) => {
    if (isPaused) {
      return;
    }
    const nextScore = score + delta;
    setScore(nextScore);
    onScoreUpdate(nextScore);
  };

  const advanceProgressStep = () => {
    if (isPaused) {
      return;
    }
    setStepCount((prev) => prev + 1);
  };

  return (
    <div className={styles.stage} data-testid="mock-sandbox-adapter">
      <div className={styles.header}>
        <div className={styles.badges}>
          <BadgePill tone="info">Temporary Mock Adapter</BadgePill>
          <BadgePill tone={runMode === "credited" ? "official" : "default"}>
            {runMode === "credited" ? "Credited Attempt" : "Decorative Mode"}
          </BadgePill>
          <BadgePill tone={isMuted ? "warning" : "success"}>
            {isMuted ? "Audio Muted" : "Audio Active"}
          </BadgePill>
        </div>
        <span className={styles.slugNote}>
          Target Slot: <code>{gameSlug}</code> · Run #{runId}
        </span>
      </div>

      <div className={styles.readoutPanel}>
        <span className={styles.readoutLabel}>Sandbox Raw Run Score</span>
        <strong className={styles.readoutValue}>{formatNumber(score)}</strong>
        <p className={styles.readoutHint}>
          Isolated shell-test harness only — real mini-games plug into this stage slot in a later
          integration step.
        </p>
      </div>

      <div className={styles.controlsGrid}>
        <Button
          variant="primary"
          size="md"
          disabled={isPaused}
          onClick={() => addScore(25)}
        >
          +25 Live Score
        </Button>

        <Button
          variant="secondary"
          size="md"
          disabled={isPaused}
          onClick={() => addScore(100)}
        >
          +100 Live Score
        </Button>

        <Button
          variant="ghost"
          size="md"
          disabled={isPaused}
          onClick={advanceProgressStep}
        >
          +1 Progress Step ({stepCount})
        </Button>

        <Button
          variant="coral"
          size="md"
          disabled={isPaused}
          onClick={() => onGameOver(score)}
        >
          Finish Mock Run
        </Button>
      </div>

      <div className={styles.recoveryRow}>
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            onError("Simulated adapter runtime error triggered from Temporary Mock Adapter.")
          }
        >
          Simulate Stage Error
        </Button>
      </div>
    </div>
  );
}
