"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { FactionIcon, OfficialShieldIcon } from "@/components/ui/Icons";
import { ProgressMeter } from "@/components/ui/ProgressMeter";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import {
  formatNumber,
  formatSharePercent,
  formatTeamDisplayName,
} from "@/lib/format";
import {
  getAssignedTeamForPlayer,
  getLeaderboardsData,
  getTeamCharacterPreview,
  getTeamHubOverviewCopy,
  getTeamsCatalog,
} from "@/services/leaderboardService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { FactionId } from "@/types/platform";
import styles from "./TeamHubView.module.css";

export function TeamHubView() {
  const { activeDevPresetKey, snapshot, isLoading } = useMockSession();

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="45%" height="36px" />
        <SkeletonBlock width="100%" height="130px" />
        <SkeletonBlock width="100%" height="84px" />
        <SkeletonBlock width="100%" height="300px" />
      </div>
    );
  }

  const sessionKey = `${activeDevPresetKey}-${
    snapshot.isAuthenticated ? snapshot.player?.id ?? "user" : "guest"
  }-${snapshot.player?.factionId ?? "pending"}`;

  return <TeamHubViewInner key={sessionKey} />;
}

function TeamHubViewInner() {
  const { snapshot, isLeaderboardEmpty } = useMockSession();
  const teamHubCopy = getTeamHubOverviewCopy();
  const teamsCatalog = getTeamsCatalog();

  const { teamEntries, myTeamBreakdown } = getLeaderboardsData(
    snapshot,
    isLeaderboardEmpty
  );
  const assignedTeam = getAssignedTeamForPlayer(snapshot.player?.factionId);
  const heroTeam = myTeamBreakdown?.team ?? assignedTeam;

  const defaultTeamId: FactionId =
    (snapshot.isAuthenticated ? snapshot.player?.factionId : null) ??
    teamEntries[0]?.id ??
    teamsCatalog[0].id;

  const [selectedTeamId, setSelectedTeamId] = useState<FactionId>(defaultTeamId);

  const selectedTeam =
    teamEntries.find((team) => team.id === selectedTeamId) ?? teamEntries[0] ?? null;

  const selectedHubDetails = selectedTeam
    ? getTeamCharacterPreview(selectedTeam.id)
    : null;
  const remainingSharePercent = selectedTeam
    ? Math.max(
        0,
        Math.round(
          (100 -
            selectedTeam.topContributors.reduce(
              (acc, m) => acc + m.contributionPercent,
              0
            )) *
            10
        ) / 10
      )
    : 0;

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{teamHubCopy.eyebrow}</span>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{teamHubCopy.title}</h1>
          <BadgePill tone="official">
            <OfficialShieldIcon style={{ width: 13, height: 13 }} />
            <span>Official Points Only</span>
          </BadgePill>
        </div>
        <p className={styles.subtitle}>{teamHubCopy.subtitle}</p>
      </header>

      {!snapshot.isAuthenticated || !snapshot.player ? (
        <ComicPanelCard>
          <div className={styles.statusBanner}>
            <div>
              <BadgePill tone="info">Guest Preview</BadgePill>
              <h2 className={styles.bannerTitle}>Explore Campus Teams</h2>
              <p className={styles.bannerBody}>
                Browse team standings, provisional character pairings, and Top 3 highlights below.
                Sign in to view full member rosters.
              </p>
            </div>
            <ButtonLink href="/auth" variant="primary" size="sm">
              Sign In for Full Rosters
            </ButtonLink>
          </div>
        </ComicPanelCard>
      ) : !snapshot.player.factionId || !heroTeam ? (
        <ComicPanelCard>
          <div className={styles.statusBanner}>
            <div>
              <BadgePill tone="warning">Team Unassigned</BadgePill>
              <h2 className={styles.bannerTitle}>
                Team Assignment Unavailable — {snapshot.player.displayName}
              </h2>
              <p className={styles.bannerBody}>
                @{snapshot.player.handle}
                {snapshot.player.characterName
                  ? ` (${snapshot.player.characterName})`
                  : ""}{" "}
                does not have a verified organizer Team assignment. Browse Teams below or contact organizers.
              </p>
            </div>
            <div className={styles.bannerActions}>
              <ButtonLink href="/arena" variant="primary" size="sm">
                Visit Game Arena
              </ButtonLink>
              <ButtonLink href="/leaderboards" variant="secondary" size="sm">
                Leaderboards
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      ) : (
        <ComicPanelCard variant="accent">
          <div className={styles.myMembershipWrap}>
            <div className={styles.myMembershipTop}>
              <div className={styles.teamIdentityRow}>
                <Image
                  src={heroTeam.crestSrc}
                  alt={`${formatTeamDisplayName(heroTeam.name)} crest`}
                  width={48}
                  height={48}
                  className={styles.crestLg}
                />
                <div>
                  <div className={styles.inlinePills}>
                    <BadgePill tone="info">Your Team</BadgePill>
                    <BadgePill tone="official">
                      {myTeamBreakdown
                        ? `Rank #${myTeamBreakdown.team.rank} Overall`
                        : "Unranked"}
                    </BadgePill>
                  </div>
                  <h2 className={styles.bannerTitle}>
                    {formatTeamDisplayName(heroTeam.name)}
                  </h2>
                </div>
              </div>

              {myTeamBreakdown && selectedTeam?.id !== myTeamBreakdown.team.id ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setSelectedTeamId(myTeamBreakdown.team.id)}
                >
                  Focus My Team
                </Button>
              ) : null}
            </div>

            <div className={styles.myMetricsGrid}>
              <div className={styles.statBox}>
                <span className={styles.statLabel}>Team Combined Official</span>
                <strong className={styles.statValue}>
                  {formatNumber(myTeamBreakdown?.team.totalOfficialPoints ?? 0)} pts
                </strong>
              </div>

              <div className={styles.statBox}>
                <span className={styles.statLabel}>Your Rank in Team</span>
                <strong className={styles.statValue}>
                  {myTeamBreakdown?.currentUserContribution
                    ? `#${myTeamBreakdown.currentUserContribution.teamRank} of ${myTeamBreakdown.team.memberCount}`
                    : "Unranked"}
                </strong>
              </div>

              <div className={styles.statBox}>
                <span className={styles.statLabel}>Your Contribution (Illustrative)</span>
                <strong className={styles.statValue}>
                  {formatNumber(
                    myTeamBreakdown?.currentUserContribution?.officialPoints ??
                      snapshot.balances.officialPoints
                  )}{" "}
                  pts (
                  {formatSharePercent(
                    myTeamBreakdown?.currentUserContribution?.contributionPercent ?? 0
                  )}
                  )
                </strong>
              </div>
            </div>
          </div>
        </ComicPanelCard>
      )}

      {teamEntries.length === 0 ? (
        <section className={styles.emptySection} aria-label="Empty team hub state">
          <ComicPanelCard className={styles.emptyCard}>
            <FactionIcon style={{ width: 30, height: 30, color: "var(--currency-official)" }} />
            <h2 className={styles.emptyTitle}>No Team Standings Recorded Yet</h2>
            <p className={styles.emptyBody}>
              Team competition rankings and member contributions will populate once players earn
              Official Competition Points after unlocking campus QR levels.
            </p>
            <ButtonLink href="/arena" variant="primary" size="sm">
              Play Game Arena
            </ButtonLink>
          </ComicPanelCard>

          <div className={styles.emptyTeamsPreview}>
            {teamsCatalog.map((faction) => {
              const { character } = getTeamCharacterPreview(faction.id);
              return (
                <ComicPanelCard key={faction.id}>
                  <div className={styles.previewCard}>
                    <div className={styles.teamIdentityRow}>
                      <Image
                        src={faction.crestSrc}
                        alt={`${formatTeamDisplayName(faction.name)} crest`}
                        width={36}
                        height={36}
                        className={styles.crestSm}
                      />
                      <div className={styles.selectorText}>
                        <strong className={styles.selectorName}>
                          {formatTeamDisplayName(faction.name)}
                        </strong>
                        <span className={styles.selectorMeta}>
                          Provisional Character: {character.name}
                        </span>
                      </div>
                    </div>
                    <BadgePill>0 Official Pts Recorded</BadgePill>
                  </div>
                </ComicPanelCard>
              );
            })}
          </div>
        </section>
      ) : (
        <>
          <section className={styles.selectorSection} aria-label="Select a team to inspect">
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionHeading}>Select Team</h2>
              <span className={styles.sectionMeta}>
                Ordered by Combined Official Competition Points
              </span>
            </div>

            <div className={styles.selectorGrid} role="tablist" aria-label="Campus teams">
              {teamEntries.map((team) => {
                const isSelected = selectedTeam?.id === team.id;
                return (
                  <button
                    key={team.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`${styles.selectorCard} ${
                      isSelected ? styles.selectorCardActive : ""
                    }`.trim()}
                    onClick={() => setSelectedTeamId(team.id)}
                  >
                    <div className={styles.selectorTop}>
                      <span
                        className={`${styles.rankBadge} ${
                          team.rank === 1 ? styles.rankGold : ""
                        }`.trim()}
                      >
                        #{team.rank}
                      </span>
                      {team.isCurrentUserTeam ? (
                        <BadgePill tone="info">Your Team</BadgePill>
                      ) : null}
                    </div>

                    <div className={styles.selectorBody}>
                      <Image
                        src={team.crestSrc}
                        alt=""
                        width={34}
                        height={34}
                        className={styles.crestSm}
                      />
                      <div className={styles.selectorText}>
                        <strong className={styles.selectorName}>
                          {formatTeamDisplayName(team.name)}
                        </strong>
                        <span className={styles.selectorPts}>
                          {formatNumber(team.totalOfficialPoints)} Official pts
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {selectedTeam && selectedHubDetails ? (
            <div
              className={styles.detailStack}
              role="tabpanel"
              aria-label={`${formatTeamDisplayName(selectedTeam.name)} hub details`}
            >
              <ComicPanelCard variant="elevated">
                <div className={styles.overviewGrid}>
                  <div className={styles.overviewMain}>
                    <div className={styles.teamIdentityRow}>
                      <Image
                        src={selectedTeam.crestSrc}
                        alt={`${formatTeamDisplayName(selectedTeam.name)} crest`}
                        width={56}
                        height={56}
                        className={styles.crestLg}
                      />
                      <div>
                        <div className={styles.inlinePills}>
                          <BadgePill tone={selectedTeam.rank === 1 ? "official" : "default"}>
                            Rank #{selectedTeam.rank} of {teamEntries.length}
                          </BadgePill>
                          {selectedTeam.isCurrentUserTeam ? (
                            <BadgePill tone="info">Your Team</BadgePill>
                          ) : null}
                        </div>
                        <h2 className={styles.detailTitle}>
                          {formatTeamDisplayName(selectedTeam.name)}
                        </h2>
                        <p className={styles.detailMotto}>{selectedTeam.motto}</p>
                      </div>
                    </div>

                    <p className={styles.detailDescription}>
                      {selectedHubDetails.profile.description}
                    </p>

                    <div className={styles.overviewStats}>
                      <div className={styles.statBox}>
                        <span className={styles.statLabel}>Combined Official Points</span>
                        <strong className={styles.statValue}>
                          {formatNumber(selectedTeam.totalOfficialPoints)} pts
                        </strong>
                      </div>
                      <div className={styles.statBox}>
                        <span className={styles.statLabel}>Active Roster Size</span>
                        <strong className={styles.statValue}>
                          {selectedTeam.memberCount} Members
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className={styles.characterBox}>
                    <div className={styles.inlinePills}>
                      <BadgePill tone="warning">Provisional Pairing [OPEN DECISION]</BadgePill>
                    </div>
                    <div className={styles.characterHeader}>
                      <Image
                        src={selectedHubDetails.character.artworkSrc}
                        alt={selectedHubDetails.character.name}
                        width={56}
                        height={56}
                        className={styles.characterImg}
                      />
                      <div>
                        <span className={styles.characterArchetype}>
                          {selectedHubDetails.character.archetype}
                        </span>
                        <h3 className={styles.characterName}>
                          {selectedHubDetails.character.name}
                        </h3>
                      </div>
                    </div>
                    <p className={styles.characterDesc}>
                      {selectedHubDetails.character.shortDescription}
                    </p>
                    <p className={styles.pairingNote}>{teamHubCopy.characterPairingNote}</p>
                  </div>
                </div>
              </ComicPanelCard>

              <ComicPanelCard>
                <div className={styles.performanceSection}>
                  <div className={styles.sectionHead}>
                    <div>
                      <h3 className={styles.subTitle}>Top 3 Contributors &amp; Distribution</h3>
                      <p className={styles.sectionMeta}>
                        Illustrative share of {formatTeamDisplayName(selectedTeam.name)}&apos;s
                        combined Official Competition Points
                      </p>
                    </div>
                    <Link href="/leaderboards" className={styles.inlineLink}>
                      View Full Leaderboards →
                    </Link>
                  </div>

                  {selectedTeam.topContributors.length > 0 ? (
                    <ol className={styles.contributorsList}>
                      {selectedTeam.topContributors.map((member) => (
                        <li
                          key={member.id}
                          className={`${styles.contributorItem} ${
                            member.isCurrentUser ? styles.memberRowYou : ""
                          }`.trim()}
                        >
                          <div className={styles.contributorTop}>
                            <div className={styles.memberLeft}>
                              <span
                                className={`${styles.rankBadge} ${
                                  member.teamRank === 1 ? styles.rankGold : ""
                                }`.trim()}
                              >
                                #{member.teamRank}
                              </span>
                              <Image
                                src={member.avatarSrc}
                                alt={member.displayName}
                                width={36}
                                height={36}
                                className={styles.avatar}
                              />
                              <div className={styles.nameGroup}>
                                <div className={styles.nameLine}>
                                  <Link
                                    href={`/players/${member.handle}`}
                                    className={styles.profileLink}
                                  >
                                    {member.displayName}
                                  </Link>
                                  <span className={styles.handleTag}>@{member.handle}</span>
                                  {member.isCurrentUser ? (
                                    <BadgePill tone="info">You</BadgePill>
                                  ) : null}
                                </div>
                                {member.characterName ? (
                                  <span className={styles.memberChar}>{member.characterName}</span>
                                ) : null}
                              </div>
                            </div>

                            <div className={styles.pointsBlock}>
                              <strong className={styles.memberPts}>
                                {formatNumber(member.officialPoints)} pts
                              </strong>
                              <span className={styles.memberShare}>
                                {formatSharePercent(member.contributionPercent)} of team
                              </span>
                            </div>
                          </div>

                          <ProgressMeter
                            value={member.contributionPercent}
                            max={100}
                            tone="official"
                            label={`${member.displayName} team contribution share`}
                          />
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className={styles.sectionMeta}>
                      No registered players assigned to {formatTeamDisplayName(selectedTeam.name)} yet.
                    </p>
                  )}

                  {selectedTeam.memberCount > 3 && selectedTeam.totalOfficialPoints > 0 ? (
                    <div className={styles.otherShareRow}>
                      <span>
                        Remaining {selectedTeam.memberCount - 3} contributors combined share
                        (illustrative):
                      </span>
                      <strong className={styles.memberShareValue}>
                        {formatSharePercent(remainingSharePercent)}
                      </strong>
                    </div>
                  ) : null}
                </div>
              </ComicPanelCard>

              <section className={styles.rosterSection} aria-label="Complete team member roster">
                <div className={styles.sectionHead}>
                  <h3 className={styles.subTitle}>
                    Complete Member Roster ({selectedTeam.memberCount})
                  </h3>
                  <span className={styles.sectionMeta}>
                    Team-internal rank by Official Competition Points
                  </span>
                </div>

                {!snapshot.isAuthenticated ? (
                  <ComicPanelCard className={styles.emptyCard}>
                    <FactionIcon
                      style={{ width: 28, height: 28, color: "var(--accent-primary)" }}
                    />
                    <h4 className={styles.emptyTitle}>Sign In for Complete Member Roster</h4>
                    <p className={styles.emptyBody}>
                      Team overviews and Top 3 highlights are public, while the complete roster for{" "}
                      {formatTeamDisplayName(selectedTeam.name)} requires signing in.
                    </p>
                    <ButtonLink href="/auth" variant="primary" size="sm">
                      Log In to View Complete Roster
                    </ButtonLink>
                  </ComicPanelCard>
                ) : selectedTeam.allMembers.length === 0 ? (
                  <ComicPanelCard className={styles.emptyCard}>
                    <FactionIcon
                      style={{ width: 28, height: 28, color: "var(--accent-primary)" }}
                    />
                    <h4 className={styles.emptyTitle}>No Team Members Assigned Yet</h4>
                    <p className={styles.emptyBody}>
                      No registered players are currently assigned to{" "}
                      {formatTeamDisplayName(selectedTeam.name)}.
                    </p>
                  </ComicPanelCard>
                ) : (
                  <ol className={styles.rosterList}>
                    {selectedTeam.allMembers.map((member) => (
                      <li
                        key={member.id}
                        className={`${styles.memberRow} ${
                          member.isCurrentUser ? styles.memberRowYou : ""
                        }`.trim()}
                      >
                        <div className={styles.memberLeft}>
                          <span
                            className={`${styles.rankBadge} ${
                              member.teamRank === 1 ? styles.rankGold : ""
                            }`.trim()}
                          >
                            #{member.teamRank}
                          </span>

                          <Image
                            src={member.avatarSrc}
                            alt={member.displayName}
                            width={36}
                            height={36}
                            className={styles.avatar}
                          />

                          <div className={styles.nameGroup}>
                            <div className={styles.nameLine}>
                              <Link
                                href={`/players/${member.handle}`}
                                className={styles.profileLink}
                              >
                                {member.displayName}
                              </Link>
                              <span className={styles.handleTag}>@{member.handle}</span>
                              {member.isCurrentUser ? (
                                <BadgePill tone="info">You</BadgePill>
                              ) : null}
                            </div>
                            {member.characterName ? (
                              <span className={styles.memberChar}>{member.characterName}</span>
                            ) : null}
                          </div>
                        </div>

                        <div className={styles.pointsBlock}>
                          <span className={styles.memberShare}>
                            Share (Illustrative): {formatSharePercent(member.contributionPercent)}
                          </span>
                          <strong className={styles.memberPts}>
                            {formatNumber(member.officialPoints)} pts
                          </strong>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          ) : null}
        </>
      )}

      <footer className={styles.footerNotes}>
        <p>{teamHubCopy.scoringDisclaimer}</p>
        <p>{teamHubCopy.privacyDisclaimer}</p>
      </footer>
    </div>
  );
}
