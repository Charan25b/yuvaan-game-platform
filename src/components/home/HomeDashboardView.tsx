"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PreGameDrawer } from "@/components/games/PreGameDrawer";
import { LiveCompetitionBanner } from "@/components/home/LiveCompetitionBanner";
import { PlatformStatsStrip } from "@/components/home/PlatformStatsStrip";
import { RecentActivityList } from "@/components/home/RecentActivityList";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import {
  BellIcon,
  CalendarIcon,
  OfficialShieldIcon,
  QrScanIcon,
  RedeemableGemIcon,
} from "@/components/ui/Icons";
import { ProgressMeter } from "@/components/ui/ProgressMeter";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { formatNumber } from "@/lib/format";
import { listEvents } from "@/services/eventsService";
import { getArenaGamesForPlayer } from "@/services/gamesService";
import { getAssignedTeamForPlayer } from "@/services/leaderboardService";
import { getHomeInformationalContent } from "@/services/platformInfoService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { FactionId, MiniGameCatalogItem } from "@/types/platform";
import styles from "./HomeDashboardView.module.css";

const MAX_DISPLAY_PIPS = 5;

function getTeamAccentClass(factionId: FactionId | null | undefined): string {
  if (factionId === "ember-forge") return styles.teamEmber;
  if (factionId === "astral-weave") return styles.teamAstral;
  if (factionId === "verdant-pact") return styles.teamVerdant;
  return "";
}

export function HomeDashboardView() {
  const {
    snapshot,
    gameStatsBySlug,
    notifications,
    recentActivity,
    isLoading,
    isEventsEmpty,
    reducedMotion,
    openQrModal,
    toggleNotifications,
  } = useMockSession();

  const [selectedGame, setSelectedGame] = useState<MiniGameCatalogItem | null>(null);
  const games = getArenaGamesForPlayer(snapshot.isAuthenticated, gameStatsBySlug);
  const { liveBanner, platformStats } = getHomeInformationalContent();
  const events = listEvents(isEventsEmpty);
  const featuredEvent = events.find((evt) => evt.isFeatured) ?? events[0] ?? null;

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <div className={styles.heroGrid}>
          <ComicPanelCard variant="accent">
            <div className={styles.skeletonStack}>
              <SkeletonBlock width="62%" height="36px" />
              <SkeletonBlock width="100%" height="96px" />
            </div>
          </ComicPanelCard>
          <div className={styles.scorePair}>
            <SkeletonBlock width="100%" height="128px" />
            <SkeletonBlock width="100%" height="128px" />
          </div>
        </div>
        <SkeletonBlock width="100%" height="92px" />
        <div className={styles.mainGrid}>
          <SkeletonBlock width="100%" height="260px" />
          <SkeletonBlock width="100%" height="260px" />
        </div>
      </div>
    );
  }

  const player = snapshot.player;
  const assignedTeam = getAssignedTeamForPlayer(player?.factionId);
  const { currentLevel, levelTitle, officialScoreCap, remainingCapRoom, isCapReached } =
    snapshot.levelInfo;
  const filledPips = Math.min(snapshot.availableCredits, MAX_DISPLAY_PIPS);

  let questTone: "official" | "warning" | "success" = "official";
  let questStatusLabel = "Official Active";
  if (currentLevel === 0) {
    questTone = "warning";
    questStatusLabel = "Scan LVL 1 QR";
  } else if (officialScoreCap === null) {
    questTone = "success";
    questStatusLabel = "Uncapped Tier";
  } else if (isCapReached) {
    questTone = "warning";
    questStatusLabel = "Cap Reached";
  }

  return (
    <div className={styles.stack}>
      {/* ZONE 1: Editorial Player Pass + Color-Blocked Dual Economy */}
      <section className={styles.heroGrid} aria-label="Player overview and balances">
        <ComicPanelCard
          variant="accent"
          cornerTab={player ? "Player Pass" : "Yuvaan 2027"}
          className={styles.passCard}
        >
          <div className={styles.passInner}>
            <div className={styles.heroHead}>
              <div className={styles.identityRow}>
                <div className={styles.avatarFrame}>
                  <Image
                    src={player?.avatarSrc ?? "/assets/avatar-adventurer.svg"}
                    alt={player?.displayName ?? "Guest Player"}
                    width={60}
                    height={60}
                    className={styles.avatar}
                  />
                </div>

                <div className={styles.identityText}>
                  <h1 className={styles.playerTitle}>
                    {player
                      ? `Welcome, ${player.displayName}`
                      : "Campus Quest & Mini-Game Hub"}
                  </h1>

                  <span className={styles.handleLine}>
                    {player
                      ? `@${player.handle}`
                      : "Sign in to save Official Points, Ranks, and Game Credits."}
                  </span>

                  {player ? (
                    <div className={styles.meta}>
                      {player.characterName ? (
                        <BadgePill tone="info">{player.characterName}</BadgePill>
                      ) : null}

                      {assignedTeam ? (
                        <BadgePill className={getTeamAccentClass(assignedTeam.id)}>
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
                  <span className="tabular-nums">{notifications.length}</span>
                </button>
              </div>
            </div>

            {player ? (
              <div className={styles.vitalsBar}>
                <div className={styles.vitalCell}>
                  <span className={styles.vitalLabel}>Overall Rank</span>
                  <strong className={`${styles.vitalValue} tabular-nums`}>
                    {player.individualRank !== null ? `#${player.individualRank}` : "Unranked"}
                  </strong>
                </div>

                <div className={styles.vitalCell}>
                  <span className={styles.vitalLabel}>Team Rank</span>
                  <strong className={`${styles.vitalValue} tabular-nums`}>
                    {assignedTeam
                      ? `#${assignedTeam.rank} · ${assignedTeam.name}`
                      : "Pending"}
                  </strong>
                </div>

                <div className={`${styles.vitalCell} ${styles.creditsCell}`}>
                  <div className={styles.creditsTop}>
                    <span className={styles.vitalLabel}>Game Credits · Attempts</span>
                    <strong className={`${styles.creditsNumber} tabular-nums`}>
                      {snapshot.availableCredits}
                    </strong>
                  </div>
                  <div
                    className={styles.pipsRow}
                    aria-label={`${snapshot.availableCredits} Game Credits available`}
                  >
                    {Array.from({ length: MAX_DISPLAY_PIPS }, (_, idx) => (
                      <span
                        key={idx}
                        className={`${styles.creditPip} ${
                          idx < filledPips ? styles.creditPipActive : ""
                        }`.trim()}
                        aria-hidden="true"
                      />
                    ))}
                    <span className={styles.creditsCaption}>
                      {snapshot.availableCredits > 0 ? "Credited runs" : "Decorative mode"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.guestFooterStrip}>
                <span>
                  Mini-games stay playable at Level 0 without logging in.
                </span>
                <Link href="/rules" className={styles.inlineActionLink}>
                  How It Works →
                </Link>
              </div>
            )}
          </div>
        </ComicPanelCard>

        <div className={styles.scorePair}>
          <Link href="/leaderboards" className={`${styles.scorePanel} ${styles.scoreOfficial}`}>
            <div className={styles.scoreTop}>
              <span className={styles.scoreTag}>
                <OfficialShieldIcon className={styles.scoreIcon} />
                <span>Official Points</span>
              </span>
              <span className={styles.scoreArrow} aria-hidden="true">
                →
              </span>
            </div>
            <strong className={`${styles.scoreFigure} tabular-nums`}>
              {formatNumber(snapshot.balances.officialPoints)}
            </strong>
            <span className={styles.scoreHint}>
              Individual &amp; Team ranks · QR level capped
            </span>
          </Link>

          <Link href="/store" className={`${styles.scorePanel} ${styles.scoreRedeemable}`}>
            <div className={styles.scoreTop}>
              <span className={styles.scoreTag}>
                <RedeemableGemIcon className={styles.scoreIcon} />
                <span>Store Points</span>
              </span>
              <span className={styles.scoreArrow} aria-hidden="true">
                →
              </span>
            </div>
            <strong className={`${styles.scoreFigure} tabular-nums`}>
              {formatNumber(snapshot.balances.redeemablePoints)}
            </strong>
            <span className={styles.scoreHint}>
              Redeem rewards in Game Store · Open all levels
            </span>
          </Link>
        </div>
      </section>

      {/* ZONE 2: Horizontal Campus Quest Status Strip */}
      <section className={styles.questStrip} aria-label="Current quest level and cap status">
        {snapshot.isAuthenticated ? (
          <>
            <div className={styles.questMain}>
              <div
                className={`${styles.levelStamp} ${
                  currentLevel === 6
                    ? styles.levelStampMax
                    : currentLevel > 0
                      ? styles.levelStampGold
                      : styles.levelStampZero
                } halftone-panel`.trim()}
              >
                <span className={styles.levelStampKicker}>LVL</span>
                <strong className={styles.levelStampNum}>{currentLevel}</strong>
              </div>

              <div className={styles.questBody}>
                <div className={styles.questTitleRow}>
                  <h2 className={styles.questTitle}>{levelTitle}</h2>
                  <BadgePill tone={questTone}>{questStatusLabel}</BadgePill>
                </div>

                {officialScoreCap === null ? (
                  <p className={styles.questDesc}>
                    Level 6 removes your Official Competition Points cap across all mini-games.
                  </p>
                ) : currentLevel === 0 ? (
                  <p className={styles.questDesc}>
                    Official Cap: 0. Play mini-games for Store Points, or scan Level 1 campus QR.
                  </p>
                ) : (
                  <div className={styles.questMeterWrap}>
                    <div className={styles.questNumbers}>
                      <span className={styles.questDesc}>Official Cap (Illustrative)</span>
                      <strong className={`${styles.questFraction} tabular-nums`}>
                        {formatNumber(snapshot.balances.officialPoints)} /{" "}
                        {formatNumber(officialScoreCap)}
                      </strong>
                    </div>
                    <ProgressMeter
                      value={snapshot.balances.officialPoints}
                      max={officialScoreCap}
                      tone="official"
                      label="Official Competition Points cap progress"
                    />
                    <span className={styles.questRoom}>
                      {isCapReached
                        ? "0 room left — scan next Campus QR tier"
                        : `${formatNumber(remainingCapRoom ?? 0)} Official pts room remaining`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className={styles.questActions}>
              <Button size="sm" variant="coral" onClick={openQrModal}>
                <QrScanIcon style={{ width: 15, height: 15 }} />
                <span>Scan QR</span>
              </Button>
              <ButtonLink href="/levels" size="sm" variant="secondary">
                All Levels
              </ButtonLink>
            </div>
          </>
        ) : (
          <div className={styles.guestQuestInner}>
            <div>
              <h2 className={styles.questTitle}>Campus Quest Levels (0–6)</h2>
              <p className={styles.questDesc}>
                Scan physical campus QR codes after signing in to unlock Official Competition scoring tiers.
              </p>
            </div>
            <div className={styles.questActions}>
              <ButtonLink href="/levels" size="sm" variant="secondary">
                Explore Levels
              </ButtonLink>
              <ButtonLink href="/auth" size="sm" variant="primary">
                Log In
              </ButtonLink>
            </div>
          </div>
        )}
      </section>

      {/* ZONE 3: Asymmetric Arena Launchpad + Team / Events / Activity Column */}
      <div className={styles.mainGrid}>
        <section className={styles.arenaSection} aria-label="Game Arena quick launch">
          <div className={styles.sectionBar}>
            <div className={styles.sectionTitleGroup}>
              <h2 className={styles.sectionHeading}>Game Arena</h2>
              <BadgePill tone="success">Open Access</BadgePill>
            </div>
            <Link href="/arena" className={styles.inlineActionLink}>
              View Catalogue →
            </Link>
          </div>

          <div className={styles.gameDeck}>
            {games.map((game) => (
              <article key={game.slug} className={styles.gameTile}>
                <div className={styles.gameArtBox}>
                  <Image
                    src={game.thumbnailSrc}
                    alt={`${game.title} artwork`}
                    width={56}
                    height={56}
                    className={styles.gameArtImg}
                  />
                </div>

                <div className={styles.gameCopy}>
                  <div className={styles.gameTopLine}>
                    <h3 className={styles.gameTitle}>{game.title}</h3>
                    <span className={styles.gameTag}>{game.difficulty}</span>
                  </div>
                  <p className={styles.gameTagline}>{game.tagline}</p>
                  <div className={styles.gameMetrics}>
                    <span>{game.estimatedPlaytime}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Best:{" "}
                      <strong className="tabular-nums">
                        {game.personalBestScore !== null
                          ? formatNumber(game.personalBestScore)
                          : "—"}
                      </strong>
                    </span>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => setSelectedGame(game)}
                  className={styles.playBtn}
                  aria-label={`Play ${game.title} — opens pre-game briefing`}
                >
                  Play
                </Button>
              </article>
            ))}
          </div>
        </section>

        <aside className={styles.sideColumn} aria-label="Team, events, and recent activity">
          {player ? (
            <section
              className={`${styles.teamCard} ${getTeamAccentClass(assignedTeam?.id)}`.trim()}
              aria-label="Team standing"
            >
              <div className={styles.teamHead}>
                <div className={styles.teamIdentity}>
                  {assignedTeam ? (
                    <Image
                      src={assignedTeam.crestSrc}
                      alt={`Team ${assignedTeam.name} crest`}
                      width={34}
                      height={34}
                      className={styles.teamCrestBox}
                    />
                  ) : null}
                  <div>
                    <span className={styles.microLabel}>Team Standing</span>
                    <h2 className={styles.teamTitle}>
                      {assignedTeam
                        ? `#${assignedTeam.rank} · Team ${assignedTeam.name}`
                        : "Team Assignment Pending"}
                    </h2>
                  </div>
                </div>
                <Link href="/factions" className={styles.inlineActionLink}>
                  Team Hub →
                </Link>
              </div>
              <p className={styles.teamFootnote}>
                {assignedTeam
                  ? `${formatNumber(player.factionContributionPoints)} Official pts contributed · ${formatNumber(assignedTeam.totalOfficialPoints)} combined team total`
                  : "Team membership and roster contributions unlock once team assignment is active."}
              </p>
            </section>
          ) : null}

          <div className={styles.eventsDispatch}>
            <LiveCompetitionBanner banner={liveBanner} />

            {featuredEvent ? (
              <Link
                href={`/events/${featuredEvent.id}`}
                className={styles.eventSpot}
              >
                <div className={styles.eventSpotHead}>
                  <span className={styles.eventKicker}>
                    <CalendarIcon style={{ width: 14, height: 14 }} />
                    <span>Featured Fest Event</span>
                  </span>
                  <span className={styles.eventArrow}>Details →</span>
                </div>
                <strong className={styles.eventTitle}>{featuredEvent.title}</strong>
                <span className={styles.eventMeta}>
                  {featuredEvent.dateLabel} · {featuredEvent.timeLabel} · {featuredEvent.venue}
                </span>
              </Link>
            ) : (
              <Link href="/events" className={styles.eventSpot}>
                <div className={styles.eventSpotHead}>
                  <span className={styles.eventKicker}>
                    <CalendarIcon style={{ width: 14, height: 14 }} />
                    <span>Events &amp; Passes</span>
                  </span>
                  <span className={styles.eventArrow}>Browse Events →</span>
                </div>
              </Link>
            )}
          </div>

          <section className={styles.activityBox} aria-label="Recent activity">
            <div className={styles.activityHeader}>
              <h2 className={styles.activityHeading}>Recent Activity</h2>
              <div className={styles.quickNavRow}>
                <button
                  type="button"
                  onClick={toggleNotifications}
                  className={styles.inlineButtonLink}
                >
                  Alerts ({notifications.length})
                </button>
                <Link href="/store" className={styles.inlineActionLink}>
                  Store →
                </Link>
              </div>
            </div>
            <RecentActivityList items={recentActivity} />
          </section>
        </aside>
      </div>

      {/* ZONE 4: Editorial Platform Ledger */}
      <PlatformStatsStrip stats={platformStats} />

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
