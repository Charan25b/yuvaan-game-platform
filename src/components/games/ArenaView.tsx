"use client";

import Image from "next/image";
import { useState } from "react";
import { CreditPips } from "@/components/economy/CreditPips";
import { LevelSeal } from "@/components/economy/LevelSeal";
import { PreGameDrawer } from "@/components/games/PreGameDrawer";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { formatNumber } from "@/lib/format";
import { getArenaGamesForPlayer } from "@/services/gamesService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { MiniGameCatalogItem } from "@/types/platform";
import styles from "./ArenaView.module.css";

function getGameThemeClass(slug: string): string {
  if (slug === "tower-stack") return styles.themeStack;
  if (slug === "quick-tap") return styles.themePulse;
  if (slug === "sky-dash") return styles.themeGlide;
  return "";
}

export function ArenaView() {
  const {
    snapshot,
    gameStatsBySlug,
    isLoading,
    reducedMotion,
    openQrModal,
  } = useMockSession();

  const [selectedGame, setSelectedGame] = useState<MiniGameCatalogItem | null>(null);

  const games = getArenaGamesForPlayer(snapshot.isAuthenticated, gameStatsBySlug);

  const { currentLevel, officialScoreCap, remainingCapRoom, isCapReached } =
    snapshot.levelInfo;
  const isLevelZero = currentLevel === 0;
  const isUncapped = officialScoreCap === null;
  const isAuthenticated = snapshot.isAuthenticated;

  let eligibilityBadgeTone: "qr-ready" | "official" | "success" = "official";
  let eligibilityText = `${formatNumber(remainingCapRoom ?? 0)} Official pts room left`;

  if (!isAuthenticated) {
    eligibilityBadgeTone = "qr-ready";
    eligibilityText = "Guest preview — sign in to play mini-games and earn Official & Store Points";
  } else if (isLevelZero) {
    eligibilityBadgeTone = "qr-ready";
    eligibilityText = "Level 0: 0 Official Points until Level 0 QR unlocks Level 1 (Store Points active)";
  } else if (isCapReached) {
    eligibilityBadgeTone = "qr-ready";
    eligibilityText = "Official cap reached — scan next QR for Official Points";
  } else if (isUncapped) {
    eligibilityBadgeTone = "success";
    eligibilityText = "Level 6: Official Points uncapped";
  }

  const levelSealState = !isAuthenticated
    ? "locked"
    : isLevelZero || isCapReached
      ? "qr-ready"
      : "current";

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <div className={styles.eyebrowRow}>
          <span className={styles.eyebrow}>
            Game Arena · {games.length} {games.length === 1 ? "Mini-Game" : "Mini-Games"}
          </span>
          <span className={styles.openAccessNote}>
            {isAuthenticated ? "Open at every level" : "Sign in required to play"}
          </span>
        </div>
        <h1 className={styles.title}>Game Arena</h1>
        <p className={styles.subtitle}>
          {isAuthenticated
            ? "Every mini-game is open at any level. Scan campus QRs to unlock and expand Official Competition Points."
            : "Browse available mini-games below. Sign in with your student account to start Credited or Decorative runs."}
        </p>
      </header>

      {isLoading ? (
        <SkeletonBlock width="100%" height="58px" />
      ) : (
        <section className={styles.accessBar} aria-label="Official scoring eligibility and credits">
          <div className={styles.accessLeft}>
            <div className={styles.levelIdentity}>
              <LevelSeal level={currentLevel} state={levelSealState} size="sm" />
              <span className={styles.levelBadgeText}>LVL {currentLevel}</span>
            </div>
            <BadgePill tone={eligibilityBadgeTone}>{eligibilityText}</BadgePill>
            {isAuthenticated && (isLevelZero || isCapReached) ? (
              <button
                type="button"
                className={styles.qrInlineAction}
                onClick={openQrModal}
              >
                Scan QR →
              </button>
            ) : null}
          </div>

          <div className={styles.accessRight}>
            <div className={styles.creditsRow}>
              <span className={styles.creditsLabel}>Credits</span>
              <strong className={`${styles.creditsValue} tnum`}>
                {isAuthenticated ? snapshot.availableCredits : "—"}
              </strong>
              <CreditPips
                count={isAuthenticated ? snapshot.availableCredits : 0}
                maxPips={5}
                size="sm"
              />
            </div>
          </div>
        </section>
      )}

      {isLoading ? (
        <div className={styles.galleryGrid}>
          {[0, 1, 2].map((item) => (
            <div key={item} className={styles.skeletonCard}>
              <SkeletonBlock width="100%" height="180px" />
              <div className={styles.skeletonBody}>
                <SkeletonBlock width="45%" height="16px" />
                <SkeletonBlock width="70%" height="26px" />
                <SkeletonBlock width="100%" height="36px" />
              </div>
            </div>
          ))}
        </div>
      ) : games.length === 0 ? (
        <div className={styles.emptyState}>
          <h2>No Mini-Games Available Yet</h2>
          <p>
            No games are currently scheduled in this preview state. Check back once the Yuvaan 2027 game lineup goes live.
          </p>
        </div>
      ) : (
        <>
          <div className={styles.galleryGrid}>
            {games.map((game, index) => (
              <article
                key={game.slug}
                className={`${styles.galleryCard} ${getGameThemeClass(game.slug)}`.trim()}
              >
                <div className={styles.mediaStage}>
                  <Image
                    src={game.thumbnailSrc}
                    alt={`${game.title} artwork`}
                    width={320}
                    height={180}
                    className={styles.mediaImg}
                  />
                </div>

                <div className={styles.cardBody}>
                  <div className={styles.cardTop}>
                    <span className={styles.gameKicker}>
                      <span className="tnum">0{index + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{game.tags.join(" · ")}</span>
                    </span>

                    <h2 className={styles.cardTitle}>{game.title}</h2>
                    <p className={styles.cardDesc}>{game.tagline}</p>
                  </div>

                  <div className={styles.cardFooter}>
                    <dl className={styles.ledgerRow}>
                      <div className={styles.ledgerCell}>
                        <dt>Difficulty</dt>
                        <dd>{game.difficulty}</dd>
                      </div>
                      <div className={styles.ledgerCell}>
                        <dt>Duration</dt>
                        <dd className="tnum">{game.estimatedPlaytime}</dd>
                      </div>
                      <div className={`${styles.ledgerCell} ${styles.ledgerCellEnd}`}>
                        <dt>Personal Best</dt>
                        <dd className="tnum">
                          {game.personalBestScore !== null
                            ? formatNumber(game.personalBestScore)
                            : "—"}
                        </dd>
                      </div>
                    </dl>

                    <Button
                      variant="primary"
                      fullWidth
                      trailingIcon={<Icon name="play" size={14} />}
                      onClick={() => setSelectedGame(game)}
                    >
                      Play {game.title}
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <p className={styles.galleryFootnote}>
            Difficulty and playtime values are illustrative mock metadata; all games stay accessible at every Quest Level.
          </p>
        </>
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
