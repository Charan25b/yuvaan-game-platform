"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { DualCurrencyBadges } from "@/components/economy/DualCurrencyBadges";
import { LevelCapMeter } from "@/components/economy/LevelCapMeter";
import { PreGameDrawer } from "@/components/games/PreGameDrawer";
import { LiveCompetitionBanner } from "@/components/home/LiveCompetitionBanner";
import { PlatformStatsStrip } from "@/components/home/PlatformStatsStrip";
import { RecentActivityList } from "@/components/home/RecentActivityList";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { ArenaIcon, BellIcon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { listGamesForSession } from "@/games/registry";
import { formatNumber } from "@/lib/format";
import { ILLUSTRATIVE_FACTIONS } from "@/mock-data/fixtures/factions.fixture";
import {
  HOME_LIVE_COMPETITION_BANNER,
  HOME_PLATFORM_STATS,
} from "@/mock-data/fixtures/home.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { MiniGameCatalogItem } from "@/types/platform";
import styles from "./HomeDashboardView.module.css";

export function HomeDashboardView() {
  const {
    presetId,
    snapshot,
    notifications,
    recentActivity,
    isLoading,
    reducedMotion,
    openQrModal,
    toggleNotifications,
  } = useMockSession();

  const [selectedGame, setSelectedGame] = useState<MiniGameCatalogItem | null>(null);
  const games = listGamesForSession(snapshot.isAuthenticated, presetId);

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="100%" height="64px" />
        <ComicPanelCard>
          <div className={styles.innerStack}>
            <SkeletonBlock width="50%" height="32px" />
            <SkeletonBlock width="100%" height="112px" />
          </div>
        </ComicPanelCard>
        <ComicPanelCard>
          <SkeletonBlock width="100%" height="120px" />
        </ComicPanelCard>
      </div>
    );
  }

  const player = snapshot.player;
  const assignedTeam = player?.factionId
    ? ILLUSTRATIVE_FACTIONS.find((team) => team.id === player.factionId) ?? null
    : null;

  return (
    <div className={styles.stack}>
      <LiveCompetitionBanner banner={HOME_LIVE_COMPETITION_BANNER} />

      <ComicPanelCard variant="accent">
        <div className={styles.innerStack}>
          <div className={styles.heroHead}>
            <div className={styles.identityRow}>
              <Image
                src={player?.avatarSrc ?? "/assets/avatar-adventurer.svg"}
                alt={player?.displayName ?? "Guest Player"}
                width={56}
                height={56}
                className={styles.avatar}
              />

              <div className={styles.identityText}>
                <h1 className={styles.playerTitle}>
                  {player
                    ? `Welcome, ${player.displayName}`
                    : "Yuvaan 2027 Game Platform"}
                </h1>

                {player ? (
                  <span className={styles.handleLine}>@{player.handle}</span>
                ) : (
                  <span className={styles.handleLine}>
                    Sign in to track Official Points, Team Rank, and Game Credits.
                  </span>
                )}

                {player ? (
                  <div className={styles.meta}>
                    {player.characterName ? (
                      <BadgePill tone="info">{player.characterName}</BadgePill>
                    ) : null}

                    {assignedTeam ? (
                      <BadgePill>
                        <Image
                          src={assignedTeam.crestSrc}
                          alt=""
                          width={14}
                          height={14}
                          className={styles.teamCrest}
                        />
                        <span>Team {assignedTeam.name}</span>
                      </BadgePill>
                    ) : (
                      <BadgePill tone="warning">Team Pending</BadgePill>
                    )}
                  </div>
                ) : null}
              </div>
            </div>

            <div className={styles.headerActions}>
              {player ? (
                <ButtonLink href="/profile" size="sm" variant="secondary">
                  Profile
                </ButtonLink>
              ) : (
                <ButtonLink href="/auth" size="sm" variant="primary">
                  Log In
                </ButtonLink>
              )}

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
          </div>

          {player ? (
            <div className={styles.rankStrip}>
              <div className={styles.rankItem}>
                <span className={styles.rankLabel}>Individual Rank</span>
                <span className={`${styles.rankValue} tabular-nums`}>
                  {player.individualRank !== null ? `#${player.individualRank}` : "Unranked"}
                </span>
              </div>

              <div className={styles.rankItem}>
                <span className={styles.rankLabel}>Team Rank</span>
                <span className={`${styles.rankValue} tabular-nums`}>
                  {assignedTeam
                    ? `#${assignedTeam.rank} • Team ${assignedTeam.name}`
                    : "Pending"}
                </span>
              </div>
            </div>
          ) : null}

          <DualCurrencyBadges balances={snapshot.balances} mode="cards" />

          <div className={styles.creditsBar}>
            <div className={styles.creditsLabelGroup}>
              <ArenaIcon style={{ width: 18, height: 18, color: "var(--accent-primary)" }} />
              <div>
                <div className={styles.creditsTitle}>Available Game Credits</div>
                <div className={styles.creditsSub}>
                  Playable mini-game attempts — separate from Official &amp; Redeemable Points
                </div>
              </div>
            </div>
            <span className={styles.creditsCount}>
              {snapshot.availableCredits}{" "}
              {snapshot.availableCredits === 1 ? "Credit" : "Credits"}
            </span>
          </div>
        </div>
      </ComicPanelCard>

      <ComicPanelCard>
        <LevelCapMeter
          levelInfo={snapshot.levelInfo}
          officialPoints={snapshot.balances.officialPoints}
          onScanQrClick={openQrModal}
        />
      </ComicPanelCard>

      <div className={styles.twoCol}>
        <ComicPanelCard>
          <div className={styles.innerStack}>
            <div className={styles.panelHead}>
              <div className={styles.panelTitleRow}>
                <h2>Game Arena</h2>
                <BadgePill tone="success">Open Access</BadgePill>
              </div>
              <Link href="/arena" className={styles.inlineActionLink}>
                View Arena →
              </Link>
            </div>

            <div className={styles.gameList}>
              {games.map((game) => (
                <div key={game.slug} className={styles.gameRow}>
                  <div className={styles.gameInfo}>
                    <span className={styles.gameTitle}>{game.title}</span>
                    <span className={styles.gameMeta}>
                      {game.estimatedPlaytime} • Best:{" "}
                      <strong className="tabular-nums">
                        {game.personalBestScore !== null
                          ? formatNumber(game.personalBestScore)
                          : "—"}
                      </strong>
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setSelectedGame(game)}
                  >
                    Briefing &amp; Play
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </ComicPanelCard>

        <ComicPanelCard>
          <div className={styles.innerStack}>
            <div className={styles.panelHead}>
              <h2>Competition &amp; Activity</h2>
              <div className={styles.quickNavRow}>
                <Link href="/leaderboards" className={styles.inlineActionLink}>
                  Leaderboards →
                </Link>
                <Link href="/store" className={styles.inlineActionLink}>
                  Game Store →
                </Link>
              </div>
            </div>

            {player ? (
              <div className={styles.teamSummaryBox}>
                <div className={styles.teamSummaryLeft}>
                  {assignedTeam ? (
                    <Image
                      src={assignedTeam.crestSrc}
                      alt=""
                      width={22}
                      height={22}
                    />
                  ) : null}
                  <span>
                    {assignedTeam
                      ? `Team ${assignedTeam.name} • ${formatNumber(player.factionContributionPoints)} Official pts contributed`
                      : "Team assignment pending final character & team rules."}
                  </span>
                </div>
                <Link href="/factions" className={styles.inlineActionLink}>
                  Teams →
                </Link>
              </div>
            ) : null}

            <div className={styles.divider} />

            <RecentActivityList items={recentActivity} />
          </div>
        </ComicPanelCard>
      </div>

      <PlatformStatsStrip stats={HOME_PLATFORM_STATS} />

      <PreGameDrawer
        game={selectedGame}
        snapshot={snapshot}
        reducedMotion={reducedMotion}
        onClose={() => setSelectedGame(null)}
        onScanQr={openQrModal}
      />
    </div>
  );
}
