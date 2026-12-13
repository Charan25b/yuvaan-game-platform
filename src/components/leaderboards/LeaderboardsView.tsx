"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { FactionIcon, OfficialShieldIcon, RanksIcon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import {
  formatNumber,
  formatSharePercent,
  formatTeamDisplayName,
} from "@/lib/format";
import {
  getLeaderboardsCopy,
  getLeaderboardsData,
} from "@/services/leaderboardService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { FactionId } from "@/types/platform";
import styles from "./LeaderboardsView.module.css";

type LeaderboardTab = "individual" | "teams" | "my-team";

function getTeamStripeClass(factionId: FactionId | null | undefined): string {
  if (factionId === "ember-forge") return styles.teamStripeEmber;
  if (factionId === "astral-weave") return styles.teamStripeAstral;
  if (factionId === "verdant-pact") return styles.teamStripeVerdant;
  if (factionId === "cobalt-crest") return styles.teamStripeCobalt;
  return "";
}

export function LeaderboardsView() {
  const { snapshot, isLoading, isLeaderboardEmpty } = useMockSession();
  const [activeTab, setActiveTab] = useState<LeaderboardTab>("individual");
  const [showAllPlayers, setShowAllPlayers] = useState(false);
  const pageCopy = getLeaderboardsCopy();

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="48%" height="36px" />
        <SkeletonBlock width="100%" height="50px" />
        <SkeletonBlock width="100%" height="110px" />
        <SkeletonBlock width="100%" height="320px" />
      </div>
    );
  }

  const { individualEntries, currentUserStanding, teamEntries, myTeamBreakdown } =
    getLeaderboardsData(snapshot, isLeaderboardEmpty);

  const visibleIndividualEntries = showAllPlayers
    ? individualEntries
    : individualEntries.slice(0, pageCopy.topSliceSize);
  const canToggleSlice = individualEntries.length > pageCopy.topSliceSize;

  const topThreeEntries = visibleIndividualEntries.slice(0, 3);
  const ledgerEntries = visibleIndividualEntries.slice(3);

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{pageCopy.eyebrow}</span>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{pageCopy.title}</h1>
          <BadgePill tone="official">
            <OfficialShieldIcon style={{ width: 13, height: 13 }} />
            <span>Official Points Only</span>
          </BadgePill>
        </div>
        <p className={styles.subtitle}>{pageCopy.subtitle}</p>
      </header>

      <div className={styles.tabsBar} role="tablist" aria-label="Leaderboard views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "individual"}
          className={`${styles.tabBtn} ${activeTab === "individual" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("individual")}
        >
          Individual
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "teams"}
          className={`${styles.tabBtn} ${activeTab === "teams" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("teams")}
        >
          Teams
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "my-team"}
          className={`${styles.tabBtn} ${activeTab === "my-team" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("my-team")}
        >
          My Team
        </button>
      </div>

      {activeTab === "individual" ? (
        <section className={styles.tabPanel} aria-label="Individual Leaderboard">
          {snapshot.isAuthenticated && snapshot.player ? (
            <div className={styles.pinnedStanding} aria-label="Your current standing">
              <div className={styles.pinnedTop}>
                <div className={styles.pinnedIdentity}>
                  <span className={styles.pinnedRankPill}>
                    {currentUserStanding?.entry
                      ? `#${currentUserStanding.entry.rank}`
                      : "Unranked"}
                  </span>
                  <Image
                    src={snapshot.player.avatarSrc}
                    alt={snapshot.player.displayName}
                    width={42}
                    height={42}
                    className={styles.avatar}
                  />
                  <div className={styles.nameGroup}>
                    <div className={styles.nameLine}>
                      <strong className={styles.pinnedName}>
                        Your Standing: {snapshot.player.displayName}
                      </strong>
                      <BadgePill tone="info">You</BadgePill>
                    </div>
                    <span className={styles.metaLine}>
                      @{snapshot.player.handle} · {snapshot.player.factionName}
                      {snapshot.player.characterName
                        ? ` · ${snapshot.player.characterName}`
                        : ""}
                    </span>
                  </div>
                </div>

                <div className={styles.pointsBlock}>
                  <span className={styles.pointsLabel}>Official Points</span>
                  <strong className={styles.pointsValueLarge}>
                    {formatNumber(snapshot.balances.officialPoints)}
                  </strong>
                </div>
              </div>

              {isLeaderboardEmpty ? (
                <p className={styles.pinnedHint}>
                  Leaderboard standings have not populated yet for this session.
                </p>
              ) : currentUserStanding?.entry === null ? (
                <p className={styles.pinnedHint}>
                  {snapshot.levelInfo.currentLevel === 0
                    ? "0 Official Competition Points — scan Level 0 campus QR for Level 1 and finish a credited run to rank."
                    : "0 Official Competition Points — finish a credited Arena run to enter ranked standings."}
                </p>
              ) : currentUserStanding?.isOutsideTopSlice && !showAllPlayers ? (
                <div className={styles.outsideNotice}>
                  <span>
                    You are currently ranked #{currentUserStanding.entry.rank} — outside the
                    Top {pageCopy.topSliceSize} preview shown below.
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setShowAllPlayers(true)}
                  >
                    Show All ({individualEntries.length})
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}

          {individualEntries.length === 0 ? (
            <ComicPanelCard className={styles.emptyCard}>
              <RanksIcon style={{ width: 28, height: 28, color: "var(--currency-official-border)" }} />
              <h2 className={styles.emptyTitle}>No Official Standings Yet</h2>
              <p className={styles.emptyBody}>
                No Official standings yet. Scan Level 0 QR for Level 1 and complete credited runs to rank.
              </p>
              <ButtonLink href="/arena" size="sm" variant="primary">
                Visit Game Arena
              </ButtonLink>
            </ComicPanelCard>
          ) : (
            <>
              {/* Leading Top 3 Contenders Band */}
              {topThreeEntries.length > 0 ? (
                <ol className={styles.topThreeGrid} aria-label="Top ranked contenders">
                  {topThreeEntries.map((entry) => {
                    const topTierClass =
                      entry.rank === 1
                        ? styles.topCardGold
                        : entry.rank === 2
                          ? styles.topCardSilver
                          : styles.topCardBronze;
                    const rankClass =
                      entry.rank === 1
                        ? styles.rankGold
                        : entry.rank === 2
                          ? styles.rankSilver
                          : styles.rankBronze;

                    return (
                      <li
                        key={entry.id}
                        className={`${styles.topCard} ${topTierClass} ${
                          entry.isCurrentUser ? styles.topCardYou : ""
                        }`.trim()}
                      >
                        <div className={styles.topCardHead}>
                          <span className={`${styles.rankBadge} ${rankClass}`.trim()}>
                            #{entry.rank}
                          </span>
                          <div className={styles.topScoreInline}>
                            <span className={styles.pointsLabel}>Official</span>
                            <strong className={styles.topScoreValue}>
                              {formatNumber(entry.officialPoints)}
                            </strong>
                          </div>
                        </div>

                        <div className={styles.topPlayerBody}>
                          <Image
                            src={entry.avatarSrc}
                            alt={entry.displayName}
                            width={42}
                            height={42}
                            className={styles.avatar}
                          />
                          <div className={styles.nameGroup}>
                            <div className={styles.nameLine}>
                              <Link
                                href={`/players/${entry.handle}`}
                                className={styles.profileLink}
                              >
                                {entry.displayName}
                              </Link>
                              {entry.isCurrentUser ? (
                                <BadgePill tone="info">You</BadgePill>
                              ) : null}
                            </div>
                            <span className={styles.handleTag}>@{entry.handle}</span>
                          </div>
                        </div>

                        <div className={styles.topTeamLine}>
                          {entry.teamCrestSrc ? (
                            <Image
                              src={entry.teamCrestSrc}
                              alt=""
                              width={14}
                              height={14}
                              className={styles.miniCrest}
                            />
                          ) : null}
                          <span>{entry.teamName}</span>
                          {entry.characterName ? <span>· {entry.characterName}</span> : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : null}

              {/* Ranks #4+ Hairline Paper Ledger */}
              {ledgerEntries.length > 0 ? (
                <div className={styles.ledgerFrame}>
                  <div className={styles.ledgerHead} aria-hidden="true">
                    <span>Rank</span>
                    <span>Player</span>
                    <span className={styles.ledgerHeadPts}>Official</span>
                  </div>

                  <ol className={styles.ledgerList} start={4}>
                    {ledgerEntries.map((entry) => (
                      <li
                        key={entry.id}
                        className={`${styles.ledgerRow} ${
                          entry.isCurrentUser ? styles.ledgerRowYou : ""
                        }`.trim()}
                      >
                        <span className={styles.ledgerRank}>#{entry.rank}</span>

                        <div className={styles.ledgerIdentity}>
                          <Image
                            src={entry.avatarSrc}
                            alt={entry.displayName}
                            width={34}
                            height={34}
                            className={styles.avatar}
                          />
                          <div className={styles.nameGroup}>
                            <div className={styles.nameLine}>
                              <Link
                                href={`/players/${entry.handle}`}
                                className={styles.profileLink}
                              >
                                {entry.displayName}
                              </Link>
                              <span className={styles.handleTag}>@{entry.handle}</span>
                              {entry.isCurrentUser ? (
                                <BadgePill tone="info">You</BadgePill>
                              ) : null}
                            </div>

                            <div className={styles.identityMeta}>
                              {entry.teamCrestSrc ? (
                                <Image
                                  src={entry.teamCrestSrc}
                                  alt=""
                                  width={13}
                                  height={13}
                                  className={styles.miniCrest}
                                />
                              ) : null}
                              <span>{entry.teamName}</span>
                              {entry.characterName ? (
                                <span>· {entry.characterName}</span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className={styles.ledgerPtsCell}>
                          <strong className={styles.pointsValue}>
                            {formatNumber(entry.officialPoints)}
                          </strong>
                          <span className={styles.ptsUnit}>pts</span>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}

              {canToggleSlice ? (
                <div className={styles.sliceFooter}>
                  <span className={styles.sliceSummary}>
                    Showing {visibleIndividualEntries.length} of {individualEntries.length}{" "}
                    ranked players
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setShowAllPlayers((prev) => !prev)}
                  >
                    {showAllPlayers
                      ? `Show Top ${pageCopy.topSliceSize}`
                      : `Show All Players (${individualEntries.length})`}
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {activeTab === "teams" ? (
        <section className={styles.tabPanel} aria-label="Team Leaderboard">
          {teamEntries.length === 0 ? (
            <ComicPanelCard className={styles.emptyCard}>
              <FactionIcon style={{ width: 28, height: 28, color: "var(--currency-official-border)" }} />
              <h2 className={styles.emptyTitle}>No Team Standings Yet</h2>
              <p className={styles.emptyBody}>
                Team rankings will appear once official member contributions are recorded.
              </p>
              <ButtonLink href="/arena" size="sm" variant="primary">
                Explore Game Arena
              </ButtonLink>
            </ComicPanelCard>
          ) : (
            <>
              <div className={styles.teamStack}>
                {teamEntries.map((team) => (
                  <article
                    key={team.id}
                    className={`${styles.teamDossier} ${getTeamStripeClass(team.id)} ${
                      team.rank === 1 ? styles.teamDossierLead : ""
                    } ${team.isCurrentUserTeam ? styles.teamDossierYou : ""}`.trim()}
                  >
                    <div className={styles.teamBannerHead}>
                      <div className={styles.teamIdentity}>
                        <span
                          className={`${styles.rankBadge} ${
                            team.rank === 1
                              ? styles.rankGold
                              : team.rank === 2
                                ? styles.rankSilver
                                : styles.rankBronze
                          }`.trim()}
                        >
                          #{team.rank}
                        </span>
                        <Image
                          src={team.crestSrc}
                          alt={`${formatTeamDisplayName(team.name)} crest`}
                          width={46}
                          height={46}
                          className={styles.teamCrest}
                        />
                        <div>
                          <div className={styles.nameLine}>
                            <h2 className={styles.teamName}>
                              {formatTeamDisplayName(team.name)}
                            </h2>
                            {team.isCurrentUserTeam ? (
                              <BadgePill tone="info">Your Team</BadgePill>
                            ) : null}
                          </div>
                          <p className={styles.teamMotto}>{team.motto}</p>
                        </div>
                      </div>

                      <div className={styles.teamTotalBlock}>
                        <span className={styles.pointsLabel}>Combined Official Points</span>
                        <strong className={styles.teamTotalValue}>
                          {formatNumber(team.totalOfficialPoints)}
                        </strong>
                      </div>
                    </div>

                    <div className={styles.contributorsTable}>
                      <div className={styles.contributorsHeader}>
                        <span className={styles.contributorsHeading}>
                          Top 3 Contributing Members
                        </span>
                        <span className={styles.contributorsMeta}>
                          {team.memberCount} total members
                        </span>
                      </div>

                      {team.topContributors.length > 0 ? (
                        <ol className={styles.topContributorsList}>
                          {team.topContributors.map((member) => (
                            <li key={member.id} className={styles.contributorRow}>
                              <div className={styles.contributorLeft}>
                                <span className={styles.teamRankNum}>#{member.teamRank}</span>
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
                              <strong className={styles.contributorPts}>
                                {formatNumber(member.officialPoints)} pts
                              </strong>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className={styles.contributorsMeta}>
                          No registered players assigned to this Team yet.
                        </p>
                      )}
                    </div>

                    <div className={styles.teamActions}>
                      {team.isCurrentUserTeam ? (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => setActiveTab("my-team")}
                        >
                          Inspect My Team Contribution
                        </Button>
                      ) : null}
                      <Link href="/factions" className={styles.inlineLink}>
                        Visit Team Hub →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
              <p className={styles.noteStrip}>{pageCopy.teamConsistencyNote}</p>
            </>
          )}
        </section>
      ) : null}

      {activeTab === "my-team" ? (
        <section className={styles.tabPanel} aria-label="My Team Contribution">
          {!snapshot.isAuthenticated || !snapshot.player ? (
            <ComicPanelCard className={styles.emptyCard}>
              <FactionIcon style={{ width: 28, height: 28, color: "var(--accent-primary)" }} />
              <h2 className={styles.emptyTitle}>Sign In for Team Contribution Breakdown</h2>
              <p className={styles.emptyBody}>
                Individual member rosters and team contribution breakdowns are visible only to
                signed-in players on that team.
              </p>
              <ButtonLink href="/auth" size="md" variant="primary">
                Log In to View Team
              </ButtonLink>
            </ComicPanelCard>
          ) : isLeaderboardEmpty ? (
            <ComicPanelCard className={styles.emptyCard}>
              <FactionIcon style={{ width: 28, height: 28, color: "var(--currency-official-border)" }} />
              <h2 className={styles.emptyTitle}>No Team Contributions Recorded Yet</h2>
              <p className={styles.emptyBody}>
                Team member breakdowns will populate once leaderboard rankings open.
              </p>
              <ButtonLink href="/arena" size="sm" variant="primary">
                Play Game Arena
              </ButtonLink>
            </ComicPanelCard>
          ) : !myTeamBreakdown ? (
            <ComicPanelCard className={styles.emptyCard}>
              <BadgePill tone="warning">Team Unassigned</BadgePill>
              <h2 className={styles.emptyTitle}>Team Assignment Unavailable</h2>
              <p className={styles.emptyBody}>
                Your player pass does not currently have a verified organizer Team
                assignment. Contact event organizers if your character assignment is missing.
              </p>
              <ButtonLink href="/factions" size="sm" variant="secondary">
                Visit Team Hub
              </ButtonLink>
            </ComicPanelCard>
          ) : (
            <div className={styles.myTeamStack}>
              <section
                className={`${styles.myTeamSummaryPanel} ${getTeamStripeClass(
                  myTeamBreakdown.team.id
                )}`.trim()}
                aria-label="My team summary"
              >
                <div className={styles.teamIdentity}>
                  <Image
                    src={myTeamBreakdown.team.crestSrc}
                    alt={`${formatTeamDisplayName(myTeamBreakdown.team.name)} crest`}
                    width={48}
                    height={48}
                    className={styles.teamCrest}
                  />
                  <div>
                    <BadgePill tone="official">
                      Team Rank #{myTeamBreakdown.team.rank}
                    </BadgePill>
                    <h2 className={styles.myTeamTitle}>
                      {formatTeamDisplayName(myTeamBreakdown.team.name)} Breakdown
                    </h2>
                  </div>
                </div>

                <div className={styles.myStatsBar}>
                  <div className={styles.statCell}>
                    <span className={styles.statLabel}>Team Combined Official</span>
                    <strong className={styles.statValue}>
                      {formatNumber(myTeamBreakdown.team.totalOfficialPoints)} pts
                    </strong>
                  </div>

                  <div className={styles.statCell}>
                    <span className={styles.statLabel}>Your Team Rank</span>
                    <strong className={styles.statValue}>
                      {myTeamBreakdown.currentUserContribution
                        ? `#${myTeamBreakdown.currentUserContribution.teamRank} of ${myTeamBreakdown.team.memberCount}`
                        : "Unranked"}
                    </strong>
                  </div>

                  <div className={styles.statCell}>
                    <span className={styles.statLabel}>Your Share (Illustrative)</span>
                    <strong className={styles.statValue}>
                      {formatNumber(
                        myTeamBreakdown.currentUserContribution?.officialPoints ??
                          snapshot.balances.officialPoints
                      )}{" "}
                      pts (
                      {formatSharePercent(
                        myTeamBreakdown.currentUserContribution?.contributionPercent ?? 0
                      )}
                      )
                    </strong>
                  </div>
                </div>
              </section>

              <div className={styles.rosterSection}>
                <div className={styles.sliceFooter}>
                  <h3 className={styles.rosterTitle}>
                    All Team Members ({myTeamBreakdown.team.memberCount})
                  </h3>
                  <span className={styles.sliceSummary}>
                    Sorted by Official Competition Points
                  </span>
                </div>

                <div className={styles.ledgerFrame}>
                  <div className={styles.ledgerHead} aria-hidden="true">
                    <span>Rank</span>
                    <span>Member</span>
                    <span className={styles.ledgerHeadPts}>Share &amp; Official</span>
                  </div>

                  <ol className={styles.ledgerList}>
                    {myTeamBreakdown.team.allMembers.map((member) => (
                      <li
                        key={member.id}
                        className={`${styles.ledgerRow} ${
                          member.isCurrentUser ? styles.ledgerRowYou : ""
                        }`.trim()}
                      >
                        <span
                          className={`${styles.ledgerRank} ${
                            member.teamRank === 1 ? styles.ledgerRankFirst : ""
                          }`.trim()}
                        >
                          #{member.teamRank}
                        </span>

                        <div className={styles.ledgerIdentity}>
                          <Image
                            src={member.avatarSrc}
                            alt={member.displayName}
                            width={34}
                            height={34}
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
                              <span className={styles.identityMeta}>
                                {member.characterName}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className={styles.ledgerPtsCell}>
                          <strong className={styles.pointsValue}>
                            {formatNumber(member.officialPoints)} pts
                          </strong>
                          <span className={styles.ptsUnit}>
                            {formatSharePercent(member.contributionPercent)} share
                          </span>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          )}
        </section>
      ) : null}

      <footer className={styles.footerNotes}>
        <p>{pageCopy.tieBreakerNote}</p>
        <p>{pageCopy.publicVisibilityNote}</p>
      </footer>
    </div>
  );
}
