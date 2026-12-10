"use client";

import Image from "next/image";
import Link from "next/link";
import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import {
  ArenaIcon,
  FactionIcon,
  LevelIcon,
  OfficialShieldIcon,
} from "@/components/ui/Icons";
import { ProgressMeter } from "@/components/ui/ProgressMeter";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { formatNumber } from "@/lib/format";
import { ILLUSTRATIVE_LEVEL_TIERS } from "@/mock-data/fixtures/levels.fixture";
import {
  PROFILE_COPY,
  resolvePublicPlayerProfile,
} from "@/mock-data/fixtures/profile.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./PublicPlayerProfileView.module.css";

interface PublicPlayerProfileViewProps {
  playerId: string;
}

function formatSharePercent(percent: number): string {
  return Number.isInteger(percent) ? `${percent}%` : `${percent.toFixed(1)}%`;
}

export function PublicPlayerProfileView({
  playerId,
}: PublicPlayerProfileViewProps) {
  const {
    presetId,
    snapshot,
    isLoading,
    isLeaderboardEmpty,
  } = useMockSession();

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="42%" height="36px" />
        <SkeletonBlock width="100%" height="190px" />
        <SkeletonBlock width="100%" height="160px" />
        <SkeletonBlock width="100%" height="200px" />
      </div>
    );
  }

  const profile = resolvePublicPlayerProfile(
    playerId,
    snapshot,
    presetId,
    isLeaderboardEmpty
  );

  if (!profile) {
    return (
      <div className={styles.stack}>
        <header className={styles.header}>
          <div className={styles.eyebrowRow}>
            <span className={styles.eyebrow}>{PROFILE_COPY.publicEyebrow}</span>
            <Link href="/leaderboards" className={styles.backLink}>
              Back to Leaderboards
            </Link>
          </div>
          <h1 className={styles.title}>Player Not Found</h1>
        </header>

        <ComicPanelCard>
          <div className={styles.notFoundWrap}>
            <BadgePill tone="warning">Unlisted Identity</BadgePill>
            <h2 className={styles.sectionTitle}>No Public Profile Available</h2>
            <p className={styles.mutedBody}>
              No player matching <strong>@{playerId}</strong> exists in the current
              mock competition roster. Select any contender from Leaderboards or
              Team Hub to inspect their public card.
            </p>
            <div className={styles.actionsRow}>
              <ButtonLink href="/leaderboards" variant="primary" size="sm">
                Open Leaderboards
              </ButtonLink>
              <ButtonLink href="/factions" variant="secondary" size="sm">
                Open Team Hub
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      </div>
    );
  }

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <div className={styles.eyebrowRow}>
          <span className={styles.eyebrow}>{PROFILE_COPY.publicEyebrow}</span>
          <Link href="/leaderboards" className={styles.backLink}>
            Back to Leaderboards
          </Link>
        </div>

        <div className={styles.titleRow}>
          <div>
            <h1 className={styles.title}>{profile.displayName}</h1>
            <p className={styles.handleMeta}>@{profile.handle}</p>
          </div>

          <div className={styles.inlinePills}>
            <BadgePill tone="official">
              <OfficialShieldIcon style={{ width: 13, height: 13 }} />
              <span>Public Competition View</span>
            </BadgePill>
            {profile.isCurrentUser ? (
              <ButtonLink href="/profile" variant="secondary" size="sm">
                Open My Profile
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </header>

      <ComicPanelCard variant="accent">
        <div className={styles.heroInner}>
          <div className={styles.identityBand}>
            <div className={styles.identityMain}>
              <Image
                src={profile.avatarSrc}
                alt={profile.displayName}
                width={68}
                height={68}
                className={styles.avatarImg}
              />
              <div className={styles.identityCopy}>
                <div className={styles.inlinePills}>
                  <BadgePill tone="official">
                    LVL {profile.unlockedLevel} — {profile.levelTitle}
                  </BadgePill>
                  {profile.isCurrentUser ? (
                    <BadgePill tone="info">You</BadgePill>
                  ) : null}
                </div>
                <span className={styles.boxMeta}>
                  Overall Rank{" "}
                  <strong>
                    {profile.overallRank !== null
                      ? `#${profile.overallRank}`
                      : "Unranked"}
                  </strong>{" "}
                  · {formatNumber(profile.officialPoints)} Official Competition
                  Points
                </span>
              </div>
            </div>
          </div>

          <div className={styles.characterTeamGrid}>
            <div className={styles.subIdentityBox}>
              {profile.character ? (
                <>
                  <Image
                    src={profile.character.artworkSrc}
                    alt={profile.character.name}
                    width={52}
                    height={52}
                    className={styles.artThumb}
                  />
                  <div className={styles.subBoxCopy}>
                    <span className={styles.boxKicker}>Character Identity</span>
                    <span className={styles.boxHeading}>{profile.character.name}</span>
                    <span className={styles.boxMeta}>{profile.character.archetype}</span>
                    <span className={styles.boxMeta}>{profile.character.shortDescription}</span>
                  </div>
                </>
              ) : (
                <div className={styles.subBoxCopy}>
                  <span className={styles.boxKicker}>Character Identity</span>
                  <span className={styles.boxHeading}>Character Pending</span>
                  <span className={styles.boxMeta}>
                    Provisional fantasy character assignment pending onboarding.
                  </span>
                </div>
              )}
            </div>

            <div className={styles.subIdentityBox}>
              {profile.team ? (
                <>
                  <Image
                    src={profile.team.crestSrc}
                    alt={profile.team.name}
                    width={52}
                    height={52}
                    className={styles.artThumb}
                  />
                  <div className={styles.subBoxCopy}>
                    <span className={styles.boxKicker}>Team Identity</span>
                    <span className={styles.boxHeading}>
                      Team {profile.team.name}
                    </span>
                    <span className={styles.boxMeta}>
                      Team Rank{" "}
                      {profile.team.rank !== null
                        ? `#${profile.team.rank}`
                        : "Unranked"}{" "}
                      · {profile.team.memberCount} Members
                    </span>
                    <Link href="/factions" className={styles.boxLink}>
                      Inspect in Team Hub
                    </Link>
                  </div>
                </>
              ) : (
                <div className={styles.subBoxCopy}>
                  <span className={styles.boxKicker}>Team Identity</span>
                  <BadgePill tone="warning">Team Pending</BadgePill>
                  <span className={styles.boxMeta}>
                    Team assignment rules remain [OPEN DECISION].
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </ComicPanelCard>

      <div className={styles.twoColGrid}>
        <ComicPanelCard>
          <div className={styles.panelInner}>
            <div className={styles.panelHeader}>
              <h2 className={styles.sectionTitle}>Official Competition Standing</h2>
              <BadgePill tone="official">Official Only</BadgePill>
            </div>
            <div className={styles.officialValue}>
              {formatNumber(profile.officialPoints)} pts
            </div>
            <div className={styles.statRows}>
              <div className={styles.statRow}>
                <span>Individual Overall Rank</span>
                <strong>
                  {profile.overallRank !== null
                    ? `#${profile.overallRank}`
                    : "Unranked"}
                </strong>
              </div>
              <div className={styles.statRow}>
                <span>Unlocked Campus Level</span>
                <strong>
                  LVL {profile.unlockedLevel} ({profile.levelTitle})
                </strong>
              </div>
            </div>
          </div>
        </ComicPanelCard>

        <ComicPanelCard>
          <div className={styles.panelInner}>
            <div className={styles.panelHeader}>
              <h2 className={styles.sectionTitle}>Team Contribution</h2>
              <FactionIcon style={{ width: 18, height: 18, color: "var(--currency-official)" }} />
            </div>

            {profile.team ? (
              <>
                <div className={styles.statRows}>
                  <div className={styles.statRow}>
                    <span>Team Standing</span>
                    <strong>
                      Team {profile.team.name} (
                      {profile.team.rank !== null
                        ? `#${profile.team.rank}`
                        : "Unranked"}
                      )
                    </strong>
                  </div>
                  <div className={styles.statRow}>
                    <span>Rank Within Team</span>
                    <strong>
                      {profile.team.memberTeamRank !== null
                        ? `#${profile.team.memberTeamRank} of ${profile.team.memberCount}`
                        : "Not Ranked"}
                    </strong>
                  </div>
                  <div className={styles.statRow}>
                    <span>Contribution Share (Illustrative)</span>
                    <strong>{formatSharePercent(profile.team.contributionPercent)}</strong>
                  </div>
                </div>
                <div className={styles.shareMeterBlock}>
                  <ProgressMeter
                    value={profile.team.contributionPercent}
                    max={100}
                    tone="official"
                    label="Player share of team official competition points"
                  />
                </div>
              </>
            ) : (
              <div className={styles.emptyNotice}>
                No team contribution recorded yet because this player&apos;s team
                assignment is currently Team Pending.
              </div>
            )}
          </div>
        </ComicPanelCard>
      </div>

      <ComicPanelCard>
        <div className={styles.panelInner}>
          <div className={styles.panelHeader}>
            <h2 className={styles.sectionTitle}>Unlocked Levels &amp; Progression</h2>
            <BadgePill tone="official">
              <LevelIcon style={{ width: 13, height: 13 }} />
              <span>LVL {profile.unlockedLevel} / 6</span>
            </BadgePill>
          </div>
          <div className={styles.levelRail}>
            {ILLUSTRATIVE_LEVEL_TIERS.map((tier) => {
              const isUnlocked = tier.level <= profile.unlockedLevel;
              const isCurrent = tier.level === profile.unlockedLevel;
              return (
                <div
                  key={tier.level}
                  className={`${styles.levelChip} ${
                    isUnlocked ? styles.levelChipUnlocked : ""
                  } ${isCurrent ? styles.levelChipCurrent : ""}`.trim()}
                >
                  <span className={styles.levelChipNum}>
                    LVL {tier.level}
                  </span>
                  <span className={styles.levelChipState}>
                    {isCurrent
                      ? "Current Tier"
                      : isUnlocked
                        ? "Unlocked"
                        : "Locked"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </ComicPanelCard>

      <ComicPanelCard>
        <div className={styles.panelInner}>
          <div className={styles.panelHeader}>
            <h2 className={styles.sectionTitle}>Selected Game Statistics</h2>
            <BadgePill tone="default">
              <ArenaIcon style={{ width: 13, height: 13 }} />
              <span>Illustrative</span>
            </BadgePill>
          </div>

          {profile.gameStats.length === 0 ? (
            <div className={styles.emptyNotice}>
              No public mini-game statistics recorded yet for this player.
            </div>
          ) : (
            <div className={styles.gamesGrid}>
              {profile.gameStats.map((stat) => (
                <div key={stat.slug} className={styles.gameItem}>
                  <Image
                    src={stat.thumbnailSrc}
                    alt={stat.title}
                    width={52}
                    height={52}
                    className={styles.gameThumb}
                  />
                  <div className={styles.gameCopy}>
                    <span className={styles.gameTitle}>{stat.title}</span>
                    <span className={styles.gameStatLine}>
                      Best:{" "}
                      {stat.personalBestScore !== null
                        ? formatNumber(stat.personalBestScore)
                        : "None"}
                    </span>
                    <span className={styles.gameStatLine}>
                      Runs: {stat.runsLogged}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </ComicPanelCard>

      <ComicPanelCard>
        <div className={styles.panelInner}>
          <div className={styles.panelHeader}>
            <h2 className={styles.sectionTitle}>Unlocked Achievements</h2>
            <BadgePill tone="success">{profile.achievements.length} Earned</BadgePill>
          </div>

          {profile.achievements.length === 0 ? (
            <div className={styles.emptyNotice}>
              No achievements unlocked yet for this player.
            </div>
          ) : (
            <div className={styles.achievementsGrid}>
              {profile.achievements.map((achievement) => (
                <div key={achievement.id} className={styles.achievementItem}>
                  <div className={styles.achievementTop}>
                    <span className={styles.achievementTitle}>
                      {achievement.title}
                    </span>
                    <BadgePill tone="info">{achievement.category}</BadgePill>
                  </div>
                  <p className={styles.achievementDesc}>
                    {achievement.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </ComicPanelCard>

      <p className={styles.disclaimer}>
        {PROFILE_COPY.statsAchievementDisclaimer} {PROFILE_COPY.publicVisibilityNote}
      </p>
    </div>
  );
}
