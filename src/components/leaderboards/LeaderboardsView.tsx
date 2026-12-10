"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { FactionIcon, OfficialShieldIcon, RanksIcon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { formatNumber } from "@/lib/format";
import {
  deriveLeaderboardData,
  LEADERBOARDS_PAGE_COPY,
} from "@/mock-data/fixtures/leaderboard.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./LeaderboardsView.module.css";

type LeaderboardTab = "individual" | "teams" | "my-team";

function formatSharePercent(percent: number): string {
  return Number.isInteger(percent) ? `${percent}%` : `${percent.toFixed(1)}%`;
}

export function LeaderboardsView() {
  const { snapshot, isLoading, isLeaderboardEmpty } = useMockSession();
  const [activeTab, setActiveTab] = useState<LeaderboardTab>("individual");
  const [showAllPlayers, setShowAllPlayers] = useState(false);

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
    deriveLeaderboardData(snapshot, isLeaderboardEmpty);

  const visibleIndividualEntries = showAllPlayers
    ? individualEntries
    : individualEntries.slice(0, LEADERBOARDS_PAGE_COPY.topSliceSize);
  const canToggleSlice = individualEntries.length > LEADERBOARDS_PAGE_COPY.topSliceSize;

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{LEADERBOARDS_PAGE_COPY.eyebrow}</span>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{LEADERBOARDS_PAGE_COPY.title}</h1>
          <BadgePill tone="official">
            <OfficialShieldIcon style={{ width: 13, height: 13 }} />
            <span>Official Points Only</span>
          </BadgePill>
        </div>
        <p className={styles.subtitle}>{LEADERBOARDS_PAGE_COPY.subtitle}</p>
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
                    width={40}
                    height={40}
                    className={styles.avatar}
                  />
                  <div className={styles.nameGroup}>
                    <div className={styles.nameLine}>
                      <strong>Your Standing: {snapshot.player.displayName}</strong>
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
                  <strong className={styles.pointsValue}>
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
                  0 Official Competition Points — scan Level 1 campus QR and finish a credited
                  run to enter ranked standings.
                </p>
              ) : currentUserStanding?.isOutsideTopSlice && !showAllPlayers ? (
                <div className={styles.outsideNotice}>
                  <span>
                    You are currently ranked #{currentUserStanding.entry.rank} — outside the
                    Top {LEADERBOARDS_PAGE_COPY.topSliceSize} preview shown below.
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
              <RanksIcon style={{ width: 28, height: 28, color: "var(--currency-official)" }} />
              <h2 className={styles.emptyTitle}>No Official Standings Yet</h2>
              <p className={styles.emptyBody}>
                Individual leaderboard entries will appear once students complete credited runs
                after unlocking Level 1 campus QR codes.
              </p>
              <ButtonLink href="/arena" size="sm" variant="primary">
                Visit Game Arena
              </ButtonLink>
            </ComicPanelCard>
          ) : (
            <>
              <ol className={styles.rankList}>
                {visibleIndividualEntries.map((entry) => {
                  const isTopThree = entry.rank <= 3;
                  const topClass =
                    entry.rank === 1
                      ? styles.rankGold
                      : entry.rank === 2
                        ? styles.rankSilver
                        : entry.rank === 3
                          ? styles.rankBronze
                          : "";

                  return (
                    <li
                      key={entry.id}
                      className={`${styles.playerRow} ${isTopThree ? styles.playerRowTop : ""} ${
                        entry.isCurrentUser ? styles.playerRowYou : ""
                      }`.trim()}
                    >
                      <div className={styles.rowLeft}>
                        <span className={`${styles.rankBadge} ${topClass}`.trim()}>
                          #{entry.rank}
                        </span>

                        <Image
                          src={entry.avatarSrc}
                          alt={entry.displayName}
                          width={38}
                          height={38}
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
                            {isTopThree ? (
                              <BadgePill tone={entry.rank === 1 ? "official" : "default"}>
                                Top {entry.rank}
                              </BadgePill>
                            ) : null}
                          </div>

                          <div className={styles.identityMeta}>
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
                            {entry.characterName ? (
                              <span>· {entry.characterName}</span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className={styles.pointsBlock}>
                        <span className={styles.pointsLabel}>Official</span>
                        <strong className={styles.pointsValue}>
                          {formatNumber(entry.officialPoints)}
                        </strong>
                      </div>
                    </li>
                  );
                })}
              </ol>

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
                      ? `Show Top ${LEADERBOARDS_PAGE_COPY.topSliceSize}`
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
              <FactionIcon style={{ width: 28, height: 28, color: "var(--currency-official)" }} />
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
                  <ComicPanelCard
                    key={team.id}
                    variant={team.isCurrentUserTeam ? "accent" : "default"}
                  >
                    <div className={styles.teamCardInner}>
                      <div className={styles.teamHead}>
                        <div className={styles.teamIdentity}>
                          <span
                            className={`${styles.rankBadge} ${
                              team.rank === 1 ? styles.rankGold : ""
                            }`.trim()}
                          >
                            #{team.rank}
                          </span>
                          <Image
                            src={team.crestSrc}
                            alt={`Team ${team.name} crest`}
                            width={44}
                            height={44}
                            className={styles.teamCrest}
                          />
                          <div>
                            <div className={styles.nameLine}>
                              <h2 className={styles.teamName}>Team {team.name}</h2>
                              {team.isCurrentUserTeam ? (
                                <BadgePill tone="info">Your Team</BadgePill>
                              ) : null}
                            </div>
                            <p className={styles.teamMotto}>{team.motto}</p>
                          </div>
                        </div>

                        <div className={styles.pointsBlock}>
                          <span className={styles.pointsLabel}>Combined Official Points</span>
                          <strong className={styles.pointsValueLarge}>
                            {formatNumber(team.totalOfficialPoints)}
                          </strong>
                        </div>
                      </div>

                      <div className={styles.contributorsBox}>
                        <div className={styles.contributorsHeader}>
                          <span className={styles.contributorsHeading}>
                            Top 3 Contributing Members
                          </span>
                          <span className={styles.contributorsMeta}>
                            {team.memberCount} total members
                          </span>
                        </div>

                        <ol className={styles.topContributorsList}>
                          {team.topContributors.map((member) => (
                            <li key={member.id} className={styles.contributorChip}>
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
                    </div>
                  </ComicPanelCard>
                ))}
              </div>
              <p className={styles.noteStrip}>{LEADERBOARDS_PAGE_COPY.teamConsistencyNote}</p>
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
              <FactionIcon style={{ width: 28, height: 28, color: "var(--currency-official)" }} />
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
              <BadgePill tone="warning">Team Pending</BadgePill>
              <h2 className={styles.emptyTitle}>Team Assignment Pending</h2>
              <p className={styles.emptyBody}>
                Your player pass is currently listed as Team Pending. Once team assignment is
                active, your complete roster contribution breakdown will appear here.
              </p>
              <ButtonLink href="/factions" size="sm" variant="secondary">
                Visit Team Hub
              </ButtonLink>
            </ComicPanelCard>
          ) : (
            <div className={styles.myTeamStack}>
              <ComicPanelCard variant="accent">
                <div className={styles.myTeamSummary}>
                  <div className={styles.teamIdentity}>
                    <Image
                      src={myTeamBreakdown.team.crestSrc}
                      alt={`Team ${myTeamBreakdown.team.name} crest`}
                      width={48}
                      height={48}
                      className={styles.teamCrest}
                    />
                    <div>
                      <BadgePill tone="official">
                        Team Rank #{myTeamBreakdown.team.rank}
                      </BadgePill>
                      <h2 className={styles.myTeamTitle}>
                        Team {myTeamBreakdown.team.name} Breakdown
                      </h2>
                    </div>
                  </div>

                  <div className={styles.myStatsGrid}>
                    <div className={styles.statBox}>
                      <span className={styles.statLabel}>Team Combined Official</span>
                      <strong className={styles.statValue}>
                        {formatNumber(myTeamBreakdown.team.totalOfficialPoints)} pts
                      </strong>
                    </div>

                    <div className={styles.statBox}>
                      <span className={styles.statLabel}>Your Team Rank</span>
                      <strong className={styles.statValue}>
                        {myTeamBreakdown.currentUserContribution
                          ? `#${myTeamBreakdown.currentUserContribution.teamRank} of ${myTeamBreakdown.team.memberCount}`
                          : "Unranked"}
                      </strong>
                    </div>

                    <div className={styles.statBox}>
                      <span className={styles.statLabel}>Your Contribution (Illustrative)</span>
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
                </div>
              </ComicPanelCard>

              <div className={styles.rosterSection}>
                <div className={styles.sliceFooter}>
                  <h3 className={styles.rosterTitle}>
                    All Team Members ({myTeamBreakdown.team.memberCount})
                  </h3>
                  <span className={styles.sliceSummary}>
                    Sorted by Official Competition Points
                  </span>
                </div>

                <ol className={styles.rankList}>
                  {myTeamBreakdown.team.allMembers.map((member) => (
                    <li
                      key={member.id}
                      className={`${styles.playerRow} ${
                        member.isCurrentUser ? styles.playerRowYou : ""
                      }`.trim()}
                    >
                      <div className={styles.rowLeft}>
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
                            <span className={styles.identityMeta}>
                              {member.characterName}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className={styles.pointsBlock}>
                        <span className={styles.pointsLabel}>
                          Share: {formatSharePercent(member.contributionPercent)}
                        </span>
                        <strong className={styles.pointsValue}>
                          {formatNumber(member.officialPoints)} pts
                        </strong>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </section>
      ) : null}

      <footer className={styles.footerNotes}>
        <p>{LEADERBOARDS_PAGE_COPY.tieBreakerNote}</p>
        <p>{LEADERBOARDS_PAGE_COPY.publicVisibilityNote}</p>
      </footer>
    </div>
  );
}
