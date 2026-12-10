"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/Icons";
import { formatNumber } from "@/lib/format";
import type { MiniGameCatalogItem, PlayerSessionSnapshot } from "@/types/platform";
import styles from "./PreGameDrawer.module.css";

interface PreGameDrawerProps {
  game: MiniGameCatalogItem | null;
  snapshot: PlayerSessionSnapshot;
  reducedMotion: boolean;
  onClose: () => void;
  onScanQr: () => void;
}

export function PreGameDrawer({
  game,
  snapshot,
  reducedMotion,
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
  const canLaunch = isAuthenticated && availableCredits > 0;

  let eligibilityClass = styles.eligibilityOfficial;
  let eligibilityTitle = `LVL ${levelInfo.currentLevel} Official Scoring Active`;
  let eligibilityDetail = `${formatNumber(levelInfo.remainingCapRoom ?? 0)} Official Competition Points of cap room remaining. Runs also earn Redeemable Game Points.`;

  if (isLevelZero) {
    eligibilityClass = styles.eligibilityWarning;
    eligibilityTitle = "Level 0 — Zero Official Points This Run";
    eligibilityDetail =
      "All mini-games are open to play right now. Level 0 runs earn 0 Official Competition Points until you scan a Level 1 campus QR, while still earning Redeemable Game Points.";
  } else if (isCapReached) {
    eligibilityClass = styles.eligibilityWarning;
    eligibilityTitle = `Official Cap Reached (${formatNumber(levelInfo.officialScoreCap ?? 0)})`;
    eligibilityDetail =
      "You have reached your current Official Competition Points cap. Scan your next level QR to raise the cap—you can still play for Redeemable Game Points.";
  } else if (isUncapped) {
    eligibilityClass = styles.eligibilitySuccess;
    eligibilityTitle = "Level 6 — Uncapped Official Scoring";
    eligibilityDetail =
      "Every run counts toward Official Competition Points with no upper cap, alongside Redeemable Game Points.";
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
          <BadgePill>{game.estimatedPlaytime}</BadgePill>
          {game.tags.map((tag) => (
            <BadgePill key={tag}>{tag}</BadgePill>
          ))}
          <BadgePill tone="info">
            Best:{" "}
            {game.personalBestScore !== null
              ? formatNumber(game.personalBestScore)
              : "—"}
          </BadgePill>
        </div>

        <div className={styles.sectionBox}>
          <h3 className={styles.sectionTitle}>Controls &amp; How to Play</h3>
          <p className={styles.controlsText}>{game.controlsSummary}</p>
          <ul className={styles.instructions}>
            {game.instructions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>

        <div className={`${styles.eligibilityBox} ${eligibilityClass}`}>
          <strong className={styles.sectionTitle}>{eligibilityTitle}</strong>
          <p className={styles.controlsText}>{eligibilityDetail}</p>
        </div>

        <div className={styles.creditsRow}>
          <span>Available Game Credits (Playable Attempts)</span>
          <span className={`${styles.creditsValue} tabular-nums`}>
            {availableCredits}
          </span>
        </div>

        <div className={styles.actions}>
          {canLaunch ? (
            <ButtonLink href={`/play/${game.slug}`} variant="primary" size="md">
              Start Game
            </ButtonLink>
          ) : !isAuthenticated ? (
            <ButtonLink href="/auth" variant="primary" size="md">
              Log In to Play
            </ButtonLink>
          ) : (
            <Button variant="primary" size="md" disabled>
              No Credits Available
            </Button>
          )}

          {isLevelZero || isCapReached ? (
            <Button
              variant="coral"
              size="md"
              onClick={() => {
                onClose();
                onScanQr();
              }}
            >
              Scan Level QR
            </Button>
          ) : null}

          <Button variant="secondary" size="md" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
