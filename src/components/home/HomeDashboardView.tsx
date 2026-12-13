"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CreditPips } from "@/components/economy/CreditPips";
import { LevelSeal } from "@/components/economy/LevelSeal";
import { PreGameDrawer } from "@/components/games/PreGameDrawer";
import { LiveCompetitionBanner } from "@/components/home/LiveCompetitionBanner";
import { PlatformStatsStrip } from "@/components/home/PlatformStatsStrip";
import { RecentActivityList } from "@/components/home/RecentActivityList";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import {
  Icon,
  OfficialPointsMark,
  RedeemableCoinMark,
} from "@/components/ui/Icons";
import { ProgressMeter } from "@/components/ui/ProgressMeter";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { formatNumber, formatTeamDisplayName } from "@/lib/format";
import { listEvents } from "@/services/eventsService";
import { getArenaGamesForPlayer } from "@/services/gamesService";
import { getHomePlayerStanding } from "@/services/leaderboardService";
import { getHomeInformationalContent } from "@/services/platformInfoService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { FactionId, MiniGameCatalogItem } from "@/types/platform";
import styles from "./HomeDashboardView.module.css";

const MAX_DISPLAY_PIPS = 5;

function getTeamAccentClass(factionId: FactionId | null | undefined): string {
  if (factionId === "ember-forge") return styles.teamEmber;
  if (factionId === "astral-weave") return styles.teamAstral;
  if (factionId === "verdant-pact") return styles.teamVerdant;
  if (factionId === "cobalt-crest") return styles.teamCobalt;
  return "";
}

export function HomeDashboardView() {
  const {
    snapshot,
    gameStatsBySlug,
    notifications,
    recentActivity,
    isLoading,
    isLeaderboardEmpty,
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
        <div className={styles.skeletonHero}>
          <SkeletonBlock width="48%" height="40px" />
          <SkeletonBlock width="65%" height="20px" />
        </div>
        <div className={styles.scorePanorama}>
          <SkeletonBlock width="100%" height="128px" />
          <SkeletonBlock width="100%" height="128px" />
          <SkeletonBlock width="100%" height="128px" />
        </div>
        <SkeletonBlock width="100%" height="96px" />
        <div className={styles.mainGrid}>
          <SkeletonBlock width="100%" height="260px" />
          <SkeletonBlock width="100%" height="260px" />
        </div>
      </div>
    );
  }

  const player = snapshot.player;
  const homeStanding = getHomePlayerStanding(snapshot, isLeaderboardEmpty);
  const assignedTeam = homeStanding.team;
  const { currentLevel, levelTitle, officialScoreCap, remainingCapRoom, isCapReached } =
    snapshot.levelInfo;

  let questTone: "official" | "qr-ready" | "success" = "official";
  let questStatusLabel = "Official Active";
  if (currentLevel === 0) {
    questTone = "qr-ready";
    questStatusLabel = "Scan LVL 0 QR";
  } else if (officialScoreCap === null) {
    questTone = "success";
    questStatusLabel = "Uncapped Tier";
  } else if (isCapReached) {
    questTone = "qr-ready";
    questStatusLabel = "Cap Reached";
  }

  return (
    <div className={styles.stack}>
      {/* BAND 1: Open Editorial Player Introduction & 3-Concept Economy Panorama */}
      <section className={styles.heroSection} aria-label="Player overview and balances">
        <header className={styles.masthead}>
          <div className={styles.identityBlock}>
            <Image
              src={player?.avatarSrc ?? "/assets/avatar-adventurer.svg"}
              alt={player?.displayName ?? "Guest Player"}
              width={64}
              height={64}
              className={styles.avatar}
            />

            <div className={styles.identityCopy}>
              {player ? (
                <div className={`${styles.eyebrowLine} ${getTeamAccentClass(assignedTeam?.id)}`}>
                  {assignedTeam ? (
                    <span className={styles.teamInline}>
                      <Image
                        src={assignedTeam.crestSrc}
                        alt=""
                        width={16}
                        height={16}
                        className={styles.teamCrest}
                      />
                      <strong className={styles.teamInlineName}>
                        {formatTeamDisplayName(assignedTeam.name)}
                      </strong>
                    </span>
                  ) : (
                    <span className={styles.pendingLabel}>Team Unassigned</span>
                  )}

                  {player.characterName ? (
                    <>
                      <span className={styles.dotSep} aria-hidden="true">
                        ·
                      </span>
                      <span className={styles.characterInline}>{player.characterName}</span>
                    </>
                  ) : null}
                </div>
              ) : (
                <div className={styles.eyebrowLine}>
                  <span className={styles.guestEyebrow}>Yuvaan 2027 · Guest Preview</span>
                </div>
              )}

              <h1 className={styles.playerTitle}>
                {player ? player.displayName : "Yuvaan 2027 Campus Quest"}
              </h1>

              {player ? (
                <div className={styles.vitalsLine}>
                  <span className={styles.handleMono}>@{player.handle}</span>
                  <span className={styles.dotSep} aria-hidden="true">
                    ·
                  </span>
                  <span className={styles.rankMetric}>
                    Rank{" "}
                    <strong className="tnum">
                      {homeStanding.individualRank !== null
                        ? `#${homeStanding.individualRank}`
                        : "Unranked"}
                    </strong>
                  </span>
                  <span className={styles.dotSep} aria-hidden="true">
                    ·
                  </span>
                  <span className={styles.rankMetric}>
                    Team{" "}
                    <strong className="tnum">
                      {assignedTeam
                        ? assignedTeam.rank !== null
                          ? `#${assignedTeam.rank}`
                          : "Unranked"
                        : "Pending"}
                    </strong>
                  </span>
                </div>
              ) : (
                <p className={styles.guestSub}>
                  Sign in with your student account to play mini-games, earn Official &amp; Store Points, and track Game Credits.
                </p>
              )}
            </div>
          </div>

          <div className={styles.mastheadActions}>
            {player ? (
              <>
                <ButtonLink href="/profile" size="sm" variant="secondary">
                  Profile
                </ButtonLink>
                <button
                  type="button"
                  className={styles.alertsTrigger}
                  onClick={toggleNotifications}
                  aria-label="Open activity notifications"
                >
                  <Icon name="bell" size={16} />
                  <span className="tnum">{notifications.length}</span>
                </button>
              </>
            ) : (
              <>
                <ButtonLink href="/auth" size="sm" variant="primary">
                  Log In
                </ButtonLink>
                <Link href="/rules" className={styles.textNavLink}>
                  How It Works →
                </Link>
              </>
            )}
          </div>
        </header>

        <div className={styles.scorePanorama}>
          <Link href="/leaderboards" className={`${styles.scorePlate} ${styles.scoreOfficial}`}>
            <div className={styles.scorePlateHead}>
              <span className={styles.scorePlateLabel}>
                <OfficialPointsMark className={styles.scoreIcon} />
                <span>Official Competition Points</span>
              </span>
              <Icon name="arrow-right" size={15} className={styles.scoreArrow} />
            </div>
            <strong className={`${styles.scoreNumber} tnum`}>
              {formatNumber(homeStanding.officialPoints)}
            </strong>
            <span className={styles.scoreCaption}>
              Individual &amp; Team ranks · QR level capped
            </span>
          </Link>

          <Link href="/store" className={`${styles.scorePlate} ${styles.scoreRedeemable}`}>
            <div className={styles.scorePlateHead}>
              <span className={styles.scorePlateLabel}>
                <RedeemableCoinMark className={styles.scoreIcon} />
                <span>Redeemable Game Points</span>
              </span>
              <Icon name="arrow-right" size={15} className={styles.scoreArrow} />
            </div>
            <strong className={`${styles.scoreNumber} tnum`}>
              {formatNumber(snapshot.balances.redeemablePoints)}
            </strong>
            <span className={styles.scoreCaption}>
              Spend in Game Store · Open all levels
            </span>
          </Link>

          <div className={`${styles.scorePlate} ${styles.creditsPlate}`}>
            <div className={styles.scorePlateHead}>
              <span className={styles.creditsPlateLabel}>Game Credits · Attempts</span>
              <span className={styles.creditsBadge}>
                {snapshot.isAuthenticated
                  ? snapshot.availableCredits > 0
                    ? "Credited runs"
                    : "Free play only"
                  : "Sign in to earn"}
              </span>
            </div>
            <div className={styles.creditsValueRow}>
              <strong className={`${styles.creditsFigure} tnum`}>
                {snapshot.isAuthenticated ? snapshot.availableCredits : "0"}
              </strong>
              <CreditPips
                count={snapshot.isAuthenticated ? snapshot.availableCredits : 0}
                maxPips={MAX_DISPLAY_PIPS}
                size="md"
              />
            </div>
            <span className={styles.scoreCaption}>
              1 Credit = 1 credited run across any mini-game
            </span>
          </div>
        </div>
      </section>

      {/* BAND 2: Coherent Quest Level & Cap Progress Strip */}
      <section className={styles.questBand} aria-label="Current quest level and cap status">
        {snapshot.isAuthenticated ? (
          <>
            <div className={styles.questLeft}>
              <LevelSeal
                level={currentLevel}
                state={currentLevel === 0 || isCapReached ? "qr-ready" : "current"}
                size="md"
                showPrefix
              />

              <div className={styles.questBody}>
                <div className={styles.questTitleRow}>
                  <h2 className={styles.questTitle}>{levelTitle}</h2>
                  <BadgePill tone={questTone}>{questStatusLabel}</BadgePill>
                </div>

                {officialScoreCap === null ? (
                  <p className={styles.questDesc}>
                    Level 6 unlocks uncapped Official Competition Points across all games.
                  </p>
                ) : currentLevel === 0 ? (
                  <p className={styles.questDesc}>
                    Official Cap: 0. Play for Store Points now, or scan Level 0 QR for Level 1.
                  </p>
                ) : (
                  <div className={styles.questMeterWrap}>
                    <div className={styles.questNumbers}>
                      <span className={styles.questMeta}>
                        {isCapReached
                          ? "0 Official pts room remaining — scan next Campus QR"
                          : `${formatNumber(remainingCapRoom ?? 0)} Official pts room remaining`}
                      </span>
                      <strong className={`${styles.questFraction} tnum`}>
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
                  </div>
                )}
              </div>
            </div>

            <div className={styles.questActions}>
              <Button
                size="sm"
                variant="coral"
                onClick={openQrModal}
                trailingIcon={<Icon name="qr" size={14} />}
              >
                Scan QR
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
                Scan campus QR codes after signing in to raise your Official Points cap.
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

      {/* BAND 3: Open Game Discovery List + Editorial Team, Event & Activity Dispatch */}
      <div className={styles.mainGrid}>
        <section className={styles.arenaSection} aria-label="Game Arena quick launch">
          <div className={styles.sectionRuleBar}>
            <div className={styles.sectionHeadingGroup}>
              <h2 className={styles.sectionHeading}>Play Mini-Games</h2>
              <span className={styles.sectionSubnote}>
                {snapshot.isAuthenticated ? "Open at all levels" : "Sign in to play"}
              </span>
            </div>
            <Link href="/arena" className={styles.textNavLink}>
              All Games →
            </Link>
          </div>

          <div className={styles.gameRows}>
            {games.map((game) => (
              <article key={game.slug} className={styles.gameRow}>
                <div className={styles.gameArtStage}>
                  <Image
                    src={game.thumbnailSrc}
                    alt={`${game.title} artwork`}
                    width={112}
                    height={64}
                    className={styles.gameArtImg}
                  />
                </div>

                <div className={styles.gameBody}>
                  <h3 className={styles.gameTitle}>{game.title}</h3>
                  <p className={styles.gameTagline}>{game.tagline}</p>
                  <div className={styles.gameMetrics}>
                    <span>{game.difficulty}</span>
                    <span className={styles.dotSep} aria-hidden="true">
                      ·
                    </span>
                    <span className="tnum">{game.estimatedPlaytime}</span>
                    <span className={styles.dotSep} aria-hidden="true">
                      ·
                    </span>
                    <span>
                      Best{" "}
                      <strong className="tnum">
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
                  trailingIcon={<Icon name="play" size={12} />}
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
              className={`${styles.teamStrip} ${getTeamAccentClass(assignedTeam?.id)}`.trim()}
              aria-label="Team standing"
            >
              <div className={styles.teamHead}>
                <div className={styles.teamIdentity}>
                  {assignedTeam ? (
                    <Image
                      src={assignedTeam.crestSrc}
                      alt={`${formatTeamDisplayName(assignedTeam.name)} crest`}
                      width={34}
                      height={34}
                      className={styles.teamCrestImg}
                    />
                  ) : null}
                  <div>
                    <span className={styles.sideKicker}>Team Standing</span>
                    <h2 className={styles.teamTitle}>
                      {assignedTeam
                        ? assignedTeam.rank !== null
                          ? `#${assignedTeam.rank} · ${formatTeamDisplayName(assignedTeam.name)}`
                          : formatTeamDisplayName(assignedTeam.name)
                        : "Team Assignment Unavailable"}
                    </h2>
                  </div>
                </div>
                <Link href="/factions" className={styles.textNavLink}>
                  Team Hub →
                </Link>
              </div>
              <p className={styles.teamFootnote}>
                {assignedTeam
                  ? assignedTeam.totalOfficialPoints !== null
                    ? `${formatNumber(assignedTeam.playerContributionPoints)} Official pts contributed · ${formatNumber(assignedTeam.totalOfficialPoints)} combined team total`
                    : `${formatNumber(assignedTeam.playerContributionPoints)} Official pts contributed · Combined standings currently empty.`
                  : "Contact organizers if your assigned character and Team could not be verified."}
              </p>
            </section>
          ) : null}

          <div className={styles.eventsBlock}>
            <LiveCompetitionBanner banner={liveBanner} />

            {featuredEvent ? (
              <Link
                href={`/events/${featuredEvent.id}`}
                className={styles.eventRow}
              >
                <div className={styles.eventHead}>
                  <span className={styles.eventKicker}>
                    <Icon name="calendar" size={14} />
                    <span>Featured Event</span>
                  </span>
                  <span className={styles.eventArrow}>Details →</span>
                </div>
                <strong className={styles.eventTitle}>{featuredEvent.title}</strong>
                <span className={styles.eventMeta}>
                  {featuredEvent.dateLabel} · {featuredEvent.timeLabel} · {featuredEvent.venue}
                </span>
              </Link>
            ) : (
              <Link href="/events" className={styles.eventRow}>
                <div className={styles.eventHead}>
                  <span className={styles.eventKicker}>
                    <Icon name="calendar" size={14} />
                    <span>Events &amp; Passes</span>
                  </span>
                  <span className={styles.eventArrow}>Browse Events →</span>
                </div>
              </Link>
            )}
          </div>

          <section className={styles.activitySection} aria-label="Recent activity">
            <div className={styles.sectionRuleBar}>
              <h2 className={styles.activityHeading}>Recent Activity</h2>
              <div className={styles.quickNavRow}>
                <button
                  type="button"
                  onClick={toggleNotifications}
                  className={styles.textButtonLink}
                >
                  Alerts ({notifications.length})
                </button>
                <Link href="/store" className={styles.textNavLink}>
                  Store →
                </Link>
              </div>
            </div>
            <RecentActivityList items={recentActivity} />
          </section>
        </aside>
      </div>

      {/* BAND 4: Flat Typographic Platform Ledger */}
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
