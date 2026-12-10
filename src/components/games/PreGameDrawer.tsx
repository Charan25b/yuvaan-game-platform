"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import {
  ArenaIcon,
  CloseIcon,
  OfficialShieldIcon,
  RedeemableGemIcon,
} from "@/components/ui/Icons";
import { formatNumber } from "@/lib/format";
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
  reducedMotion,
  dismissLabel = "Close",
  onClose,
  onScanQr,
}: PreGameDrawerProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!game) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [game, onClose]);

  useEffect(() => {
    if (!game || reducedMotion || !sheetRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        sheetRef.current,
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.2, ease: "power2.out" }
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
  const nextQrLevel = isLevelZero ? 1 : Math.min(6, levelInfo.currentLevel + 1);
  const effectiveBest = isAuthenticated ? game.personalBestScore : null;

  let officialStatus = `Eligible — ${formatNumber(levelInfo.remainingCapRoom ?? 0)} pts cap room left (LVL ${levelInfo.currentLevel})`;
  let redeemableStatus =
    "Eligible — earned from credited attempts without requiring QR unlocking.";
  let decorativeStatus =
    "Active during play — records your in-game run score alongside earned points.";

  if (!isAuthenticated) {
    officialStatus =
      "Log in required — official competition scoring requires an authenticated, credited run and QR level eligibility.";
    redeemableStatus =
      "Log in required — redeemable rewards require a signed-in, credited attempt.";
    decorativeStatus =
      "Log in to save personal progress and unlock credited or decorative runs.";
  } else if (!hasCredits) {
    officialStatus =
      "0 pts this run — Official Competition Points require a credit-backed attempt and QR eligibility.";
    redeemableStatus =
      "0 pts this run — Redeemable Game Points require a credit-backed attempt.";
    decorativeStatus =
      "Active — uncredited runs produce Decorative / Showcase Score only.";
  } else if (isLevelZero) {
    officialStatus =
      "0 pts this run — Level 0 requires scanning Level 1 QR before play to unlock Official Competition Points.";
  } else if (isCapReached) {
    officialStatus = `0 pts room left — LVL ${levelInfo.currentLevel} cap (${formatNumber(levelInfo.officialScoreCap ?? 0)}) reached. Scan Level ${nextQrLevel} QR to raise cap.`;
  } else if (isUncapped) {
    officialStatus =
      "Eligible — Level 6 unlocked (Official Competition Points are uncapped).";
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

        <div className={styles.metaRow}>
          <BadgePill tone="success">Open Access</BadgePill>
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
                ? "Sign In Required for Credited Play"
                : hasCredits
                  ? "Credited Attempt (Consumes 1 Credit)"
                  : "0 Credits — Decorative Mode Only"}
            </span>
            <span className={styles.creditSub}>
              {!isAuthenticated
                ? "Log in to save progress and participate in credited gameplay."
                : hasCredits
                  ? "Starting this run uses 1 of your available playable attempts."
                  : "All games stay playable without credits, yielding Decorative Score only."}
            </span>
          </div>
          <span className={styles.creditsValue}>
            {availableCredits} {availableCredits === 1 ? "Credit" : "Credits"}
          </span>
        </div>

        <div className={styles.outcomesStack} aria-label="Score type eligibility">
          <div className={`${styles.outcomeRow} ${styles.outcomeOfficial}`}>
            <OfficialShieldIcon className={styles.outcomeIcon} />
            <div className={styles.outcomeText}>
              <span className={styles.outcomeTitle}>Official Competition Points</span>
              <span className={styles.outcomeDetail}>{officialStatus}</span>
            </div>
          </div>

          <div className={`${styles.outcomeRow} ${styles.outcomeRedeemable}`}>
            <RedeemableGemIcon className={styles.outcomeIcon} />
            <div className={styles.outcomeText}>
              <span className={styles.outcomeTitle}>Redeemable Game Points</span>
              <span className={styles.outcomeDetail}>{redeemableStatus}</span>
            </div>
          </div>

          <div className={`${styles.outcomeRow} ${styles.outcomeDecorative}`}>
            <ArenaIcon className={styles.outcomeIcon} />
            <div className={styles.outcomeText}>
              <span className={styles.outcomeTitle}>Decorative / Showcase Score</span>
              <span className={styles.outcomeDetail}>{decorativeStatus}</span>
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          {!isAuthenticated ? (
            <ButtonLink href="/auth" variant="primary" size="md">
              Log In to Play
            </ButtonLink>
          ) : hasCredits ? (
            <ButtonLink href={`/play/${game.slug}`} variant="primary" size="md">
              Start Game (1 Credit)
            </ButtonLink>
          ) : (
            <ButtonLink
              href={`/play/${game.slug}?mode=decorative`}
              variant="primary"
              size="md"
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
              Scan Level {nextQrLevel} QR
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
