"use client";

import Image from "next/image";
import { DualCurrencyBadges } from "@/components/economy/DualCurrencyBadges";
import { LevelCapMeter } from "@/components/economy/LevelCapMeter";
import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { BellIcon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { ILLUSTRATIVE_GAMES } from "@/mock-data/fixtures/games.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./HomeFoundationView.module.css";

export function HomeFoundationView() {
  const {
    snapshot,
    notifications,
    isLoading,
    openQrModal,
    toggleNotifications,
  } = useMockSession();

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <ComicPanelCard>
          <div className={styles.innerStack}>
            <SkeletonBlock width="45%" height="26px" />
            <SkeletonBlock width="100%" height="96px" />
          </div>
        </ComicPanelCard>
        <ComicPanelCard>
          <SkeletonBlock width="100%" height="120px" />
        </ComicPanelCard>
      </div>
    );
  }

  return (
    <div className={styles.stack}>
      <ComicPanelCard variant="accent">
        <div className={styles.innerStack}>
          <div className={styles.heroHead}>
            <div className={styles.identityRow}>
              <Image
                src={snapshot.player?.avatarSrc ?? "/assets/avatar-adventurer.svg"}
                alt={snapshot.player?.displayName ?? "Guest Player"}
                width={54}
                height={54}
                className={styles.avatar}
              />
              <div>
                <h1>
                  {snapshot.player
                    ? `Welcome, ${snapshot.player.displayName}`
                    : "Yuvaan 2027 Command Center"}
                </h1>
                <div className={styles.meta}>
                  <BadgePill tone="info">Phase 1 Foundation</BadgePill>
                  {snapshot.player?.characterName ? (
                    <BadgePill>{snapshot.player.characterName}</BadgePill>
                  ) : null}
                  {snapshot.player ? (
                    <BadgePill>
                      {snapshot.player.factionName}
                      {snapshot.player.individualRank
                        ? ` • Rank #${snapshot.player.individualRank}`
                        : " • Unranked"}
                    </BadgePill>
                  ) : null}
                </div>
              </div>
            </div>

            <button
              type="button"
              className={styles.bellBtn}
              onClick={toggleNotifications}
              aria-label="Open activity notifications"
            >
              <BellIcon style={{ width: 16, height: 16 }} />
              <span>{notifications.length}</span>
            </button>
          </div>

          <DualCurrencyBadges balances={snapshot.balances} mode="cards" />
        </div>
      </ComicPanelCard>

      <ComicPanelCard>
        <LevelCapMeter
          levelInfo={snapshot.levelInfo}
          officialPoints={snapshot.balances.officialPoints}
          onScanQrClick={openQrModal}
        />
      </ComicPanelCard>

      <ComicPanelCard>
        <div className={styles.arenaCard}>
          <div>
            <h2>Game Arena</h2>
            <p className={styles.subtext}>
              All mini-games are open to play at any level. Phase 3 will introduce full
              arena spotlights here.
            </p>
          </div>

          <div className={styles.ctaGroup}>
            <ButtonLink href="/arena" variant="primary">
              Browse Arena
            </ButtonLink>
            {ILLUSTRATIVE_GAMES[0] ? (
              <ButtonLink
                href={`/play/${ILLUSTRATIVE_GAMES[0].slug}`}
                variant="secondary"
              >
                Play {ILLUSTRATIVE_GAMES[0].title}
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </ComicPanelCard>
    </div>
  );
}
