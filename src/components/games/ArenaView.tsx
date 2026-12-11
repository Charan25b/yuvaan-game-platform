"use client";

import Image from "next/image";
import { useState } from "react";
import { CreditPips } from "@/components/economy/CreditPips";
import { LevelSeal } from "@/components/economy/LevelSeal";
import { PreGameDrawer } from "@/components/games/PreGameDrawer";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { Icon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { getArenaGamesForPlayer } from "@/services/gamesService";
import { formatNumber } from "@/lib/format";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { MiniGameCatalogItem } from "@/types/platform";
import styles from "./ArenaView.module.css";

export function ArenaView() {
  const { snapshot, gameStatsBySlug, isLoading, reducedMotion, openQrModal } =
    useMockSession();
  const [selectedGame, setSelectedGame] = useState<MiniGameCatalogItem | null>(null);

  const games = getArenaGamesForPlayer(snapshot.isAuthenticated, gameStatsBySlug);

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="100%" height="58px" />
        <div className={styles.grid}>
          {[0, 1, 2].map((idx) => (
            <ComicPanelCard key={idx}>
              <div className={styles.cardInner}>
                <SkeletonBlock width="100%" height="140px" />
                <SkeletonBlock width="60%" height="24px" />
                <SkeletonBlock width="100%" height="44px" />
              </div>
            </ComicPanelCard>
          ))}
        </div>
      </div>
    );
  }

  const { levelInfo, availableCredits, isAuthenticated } = snapshot;
  const isLevelZero = levelInfo.currentLevel === 0;
  const isUncapped = levelInfo.officialScoreCap === null;
  const isCapReached = levelInfo.isCapReached;

  let eligibilityBadgeTone: "official" | "qr-ready" | "success" = "official";
  let eligibilityText = `${formatNumber(levelInfo.remainingCapRoom ?? 0)} Official pts room left`;

  if (!isAuthenticated) {
    eligibilityBadgeTone = "qr-ready";
    eligibilityText = "Guest preview — sign in to save Official & Redeemable Points";
  } else if (isLevelZero) {
    eligibilityBadgeTone = "qr-ready";
    eligibilityText = "Level 0: 0 Official Points until Level 1 QR scan (Redeemable active)";
  } else if (isCapReached) {
    eligibilityBadgeTone = "qr-ready";
    eligibilityText = "Official cap reached — scan next QR for Official Points";
  } else if (isUncapped) {
    eligibilityBadgeTone = "success";
    eligibilityText = "Level 6: Official Points uncapped";
  }

  const sealState = !isAuthenticated
    ? "locked"
    : isLevelZero || isCapReached
      ? "qr-ready"
      : "current";

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <h1 className={styles.title}>Game Arena</h1>
        <p className={styles.subtitle}>
          Every mini-game is open to play at any level. Unlock campus QR levels to enable
          and expand Official Competition Points.
        </p>
      </header>

      <section className={styles.statusStrip} aria-label="Arena eligibility and credits">
        <div className={styles.statusLeft}>
          <LevelSeal level={levelInfo.currentLevel} state={sealState} size="sm" />
          <BadgePill tone="success">Open Access</BadgePill>
          <BadgePill tone={eligibilityBadgeTone}>LVL {levelInfo.currentLevel}</BadgePill>
          <span>{eligibilityText}</span>
        </div>

        <div className={styles.statusRight}>
          <div className={styles.creditsBox}>
            <span className={styles.creditsChip}>
              Game Credits: {availableCredits}
            </span>
            <CreditPips count={availableCredits} maxPips={5} size="sm" />
          </div>
          {isAuthenticated && (isLevelZero || isCapReached) ? (
            <Button
              size="sm"
              variant="coral"
              onClick={openQrModal}
              trailingIcon={<Icon name="qr" size={14} />}
            >
              Scan QR
            </Button>
          ) : null}
        </div>
      </section>

      {games.length === 0 ? (
        <ComicPanelCard className={styles.emptyCard}>
          No mini-games are currently listed in this mock catalog.
        </ComicPanelCard>
      ) : (
        <div className={styles.grid}>
          {games.map((game) => (
            <ComicPanelCard key={game.slug}>
              <div className={styles.cardInner}>
                <div className={styles.thumbWrap}>
                  <Image
                    src={game.thumbnailSrc}
                    alt={`${game.title} artwork`}
                    width={320}
                    height={180}
                    className={styles.thumbImg}
                  />
                </div>

                <div>
                  <h2 className={styles.cardTitle}>{game.title}</h2>
                  <p className={styles.cardDesc}>{game.tagline}</p>
                </div>

                <div className={styles.metaRow}>
                  <BadgePill>{game.difficulty}</BadgePill>
                  <BadgePill>{game.estimatedPlaytime}</BadgePill>
                </div>

                <div className={styles.bestRow}>
                  <span className={styles.bestLabel}>Personal Best</span>
                  <span className={`${styles.bestValue} tnum`}>
                    {game.personalBestScore !== null
                      ? formatNumber(game.personalBestScore)
                      : "—"}
                  </span>
                </div>

                <Button
                  variant="primary"
                  fullWidth
                  trailingIcon={<Icon name="play" size={14} />}
                  onClick={() => setSelectedGame(game)}
                >
                  Play {game.title}
                </Button>
              </div>
            </ComicPanelCard>
          ))}
        </div>
      )}

      <PreGameDrawer
        game={selectedGame}
        snapshot={snapshot}
        reducedMotion={reducedMotion}
        dismissLabel="Return to Arena"
        onClose={() => setSelectedGame(null)}
        onScanQr={openQrModal}
      />
    </div>
  );
}
