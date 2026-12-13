"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { ScoreChip } from "@/components/economy/ScoreChip";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CloseIcon, Icon } from "@/components/ui/Icons";
import { formatNumber } from "@/lib/format";
import { useModalAccessibility } from "@/lib/useModalAccessibility";
import { useReducedMotionPreference } from "@/lib/usePrefersReducedMotion";
import type { MiniGameCatalogItem, PlayerSessionSnapshot } from "@/types/platform";
import styles from "./PreGameDrawer.module.css";

interface PreGameDrawerProps {
  game: MiniGameCatalogItem | null;
  snapshot: PlayerSessionSnapshot;
  reducedMotion: boolean;
  dismissLabel?: string;
  onClose: () => void;
  onScanQr: () => void;
}

export function PreGameDrawer({
  game,
  snapshot,
  reducedMotion: sessionReducedMotion,
  dismissLabel = "Close",
  onClose,
  onScanQr,
}: PreGameDrawerProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotionPreference(sessionReducedMotion);

  useModalAccessibility({
    isOpen: Boolean(game),
    containerRef: sheetRef,
    onClose,
  });

  useEffect(() => {
    if (!game || reducedMotion || !sheetRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        sheetRef.current,
        { y: 12 },
        { y: 0, duration: 0.16, ease: "power2.out" }
      );
    });

    return () => ctx.revert();
  }, [game, reducedMotion]);

  if (!game) {
    return null;
  }

  const { levelInfo, availableCredits, isAuthenticated } = snapshot;
  const isLevelZero = levelInfo.currentLevel === 0;
  const isUncapped = levelInfo.officialScoreCap === null;
  const isCapReached = levelInfo.isCapReached;
  const hasCredits = isAuthenticated && availableCredits > 0;
  const nextQrLevel = levelInfo.currentLevel < 6 ? levelInfo.currentLevel : null;
  const nextUnlockLevel = Math.min(6, levelInfo.currentLevel + 1);
  const effectiveBest = isAuthenticated ? game.personalBestScore : null;

  let officialStatus = `Eligible — ${formatNumber(levelInfo.remainingCapRoom ?? 0)} pts cap room left (LVL ${levelInfo.currentLevel})`;
  let redeemableStatus =
    "Eligible — earned on credited runs (no QR needed).";
  let decorativeStatus =
    "Active during play — tracks your live run score.";

  if (!isAuthenticated) {
    officialStatus =
      "Sign in required — needs a credited run and QR level eligibility.";
    redeemableStatus =
      "Sign in required — needs a credited run.";
    decorativeStatus =
      "Sign in required — guests cannot launch mini-games (credited or decorative).";
  } else if (!hasCredits) {
    officialStatus =
      "0 pts this run — needs 1 Game Credit and QR level eligibility.";
    redeemableStatus =
      "0 pts this run — needs 1 Game Credit.";
    decorativeStatus =
      "Active — free play awards Showcase Score only.";
  } else if (isLevelZero) {
    officialStatus =
      "0 pts this run — scan Level 0 QR before playing to unlock Level 1.";
  } else if (isCapReached) {
    officialStatus = `0 pts left — LVL ${levelInfo.currentLevel} cap (${formatNumber(levelInfo.officialScoreCap ?? 0)}) reached. Scan Level ${levelInfo.currentLevel} QR for Level ${nextUnlockLevel}.`;
  } else if (isUncapped) {
    officialStatus =
      "Eligible — Level 6 (uncapped Official Points).";
  }

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pregame-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className={styles.sheet} ref={sheetRef}>
        <div className={styles.header}>
          <div>
            <h2 id="pregame-drawer-title" className={styles.title}>
              {game.title}
            </h2>
            <p className={styles.tagline}>{game.tagline}</p>
            <p className={styles.objective}>
              <strong>Objective:</strong> {game.objective}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close pre-game briefing"
          >
            <CloseIcon style={{ width: 18, height: 18 }} />
          </button>
        </div>

        <div className={styles.scrollBody}>
          <div className={styles.metaRow}>
          <BadgePill tone={isAuthenticated ? "success" : "warning"}>
            {isAuthenticated ? "Open Access" : "Sign In Required"}
          </BadgePill>
          <BadgePill>{game.difficulty} (Illustrative)</BadgePill>
          <BadgePill>Est. {game.estimatedPlaytime} (Illustrative)</BadgePill>
          <BadgePill tone="info">
            Personal Best: {effectiveBest !== null ? formatNumber(effectiveBest) : "—"}
          </BadgePill>
        </div>

        <div className={styles.sectionBox}>
          <h3 className={styles.sectionTitle}>Instructions &amp; Controls</h3>
          <ul className={styles.instructions}>
            {game.instructions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>

          <div className={styles.controlsSplit}>
            <div className={styles.controlCard}>
              <span className={styles.controlHeading}>Desktop Controls</span>
              <span className={styles.controlBody}>{game.desktopControls}</span>
            </div>
            <div className={styles.controlCard}>
              <span className={styles.controlHeading}>Mobile Touch Controls</span>
              <span className={styles.controlBody}>{game.mobileControls}</span>
            </div>
          </div>
        </div>

        <div
          className={`${styles.creditStatus} ${
            isAuthenticated && !hasCredits ? styles.creditStatusWarn : ""
          }`.trim()}
        >
          <div className={styles.creditLabel}>
            <span className={styles.creditTitle}>
              {!isAuthenticated
                ? "Sign In for Credited Play"
                : hasCredits
                  ? "Credited Run (Uses 1 Credit)"
                  : "0 Credits — Free Play Only"}
            </span>
            <span className={styles.creditSub}>
              {!isAuthenticated
                ? "Log in to play mini-games, spend Game Credits, and save progress."
                : hasCredits
                  ? "Uses 1 credit · Counts toward eligible Official & Store Points."
                  : "Free play · Showcase score only (no points earned)."}
            </span>
          </div>
          <span className={styles.creditsValue}>
            {availableCredits} {availableCredits === 1 ? "Credit" : "Credits"}
          </span>
        </div>

        <div className={styles.outcomesStack} aria-label="Score type eligibility">
          <ScoreChip
            variant="official"
            label="Official Competition Points"
            value={isAuthenticated && hasCredits && !isLevelZero && !isCapReached ? "Eligible" : "0 pts"}
            sublabel={officialStatus}
            size="sm"
          />

          <ScoreChip
            variant="redeemable"
            label="Redeemable Game Points"
            value={isAuthenticated && hasCredits ? "Eligible" : "0 pts"}
            sublabel={redeemableStatus}
            size="sm"
          />

          <ScoreChip
            variant="showcase"
            label="Decorative / Showcase Score"
            value={isAuthenticated ? "Active" : "Sign in"}
            sublabel={decorativeStatus}
            size="sm"
          />
          </div>
        </div>

        <div className={styles.actions}>
          {!isAuthenticated ? (
            <ButtonLink
              href="/auth"
              variant="primary"
              size="md"
              trailingIcon={<Icon name="arrow-right" size={14} />}
            >
              Log In to Play
            </ButtonLink>
          ) : hasCredits ? (
            <ButtonLink
              href={`/play/${game.slug}`}
              variant="primary"
              size="md"
              trailingIcon={<Icon name="play" size={14} />}
            >
              Start Game (1 Credit)
            </ButtonLink>
          ) : (
            <ButtonLink
              href={`/play/${game.slug}?mode=decorative`}
              variant="primary"
              size="md"
              trailingIcon={<Icon name="play" size={14} />}
            >
              Play Decorative Mode
            </ButtonLink>
          )}

          {isAuthenticated && (isLevelZero || isCapReached) ? (
            <Button
              variant="coral"
              size="md"
              onClick={() => {
                onClose();
                onScanQr();
              }}
            >
              Scan Level {nextQrLevel ?? 0} QR
            </Button>
          ) : null}

          <Button variant="secondary" size="md" onClick={onClose}>
            {dismissLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
