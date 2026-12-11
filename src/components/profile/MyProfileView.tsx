"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { RewardVoucherDrawer } from "@/components/store/RewardVoucherDrawer";
import { REWARD_VOUCHER_COPY } from "@/constants/qrAndVouchers";
import { CreditPips } from "@/components/economy/CreditPips";
import { DualCurrencyBadges } from "@/components/economy/DualCurrencyBadges";
import { LevelCapMeter } from "@/components/economy/LevelCapMeter";
import { LevelProgressionRail } from "@/components/economy/LevelProgressionRail";
import { RecentActivityList } from "@/components/home/RecentActivityList";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import {
  ArenaIcon,
  ArrowRightIcon,
  FactionIcon,
  LevelIcon,
  StoreIcon,
  UserIcon,
} from "@/components/ui/Icons";
import { ProgressMeter } from "@/components/ui/ProgressMeter";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import {
  formatLevelContextTag,
  formatLevelTitleBadge,
  formatNumber,
  formatSharePercent,
  formatTeamDisplayName,
} from "@/lib/format";
import {
  getOwnerProfile,
  getProfileCopy,
  getProfileLevelTiers,
} from "@/services/profileService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { OwnerInventoryItem } from "@/types/platform";
import styles from "./MyProfileView.module.css";

export function MyProfileView() {
  const {
    snapshot,
    inventoryItems,
    gameStatsBySlug,
    recentActivity,
    isLoading,
    isLeaderboardEmpty,
    reducedMotion,
    openQrModal,
    logoutMockSession,
  } = useMockSession();

  const [selectedVoucherItem, setSelectedVoucherItem] =
    useState<OwnerInventoryItem | null>(null);

  const profileCopy = getProfileCopy();
  const levelTiers = getProfileLevelTiers();

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="40%" height="36px" />
        <SkeletonBlock width="100%" height="180px" />
        <SkeletonBlock width="100%" height="120px" />
        <SkeletonBlock width="100%" height="220px" />
      </div>
    );
  }

  const myProfile = getOwnerProfile(
    snapshot,
    isLeaderboardEmpty,
    inventoryItems,
    gameStatsBySlug
  );

  if (!myProfile) {
    return (
      <div className={styles.stack}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>{profileCopy.myEyebrow}</span>
          <h1 className={styles.title}>My Profile</h1>
        </header>

        <ComicPanelCard>
          <div className={styles.guestWrap}>
            <BadgePill tone="warning">Signed Out</BadgePill>
            <h2 className={styles.sectionTitle}>Sign In to View Your Profile</h2>
            <p className={styles.mutedBody}>
              Your Redeemable Game Points, Available Game Credits, private
              account contact, inventory overview, and full achievement tracker
              are visible only while signed in.
            </p>
            <div className={styles.actionsRow}>
              <ButtonLink href="/auth" variant="primary" size="sm">
                Log In / Register
              </ButtonLink>
              <ButtonLink href="/leaderboards" variant="secondary" size="sm">
                Browse Leaderboards
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      </div>
    );
  }

  const pub = myProfile.publicProfile;
  const earnedCount = pub.achievements.filter((a) => a.unlocked).length;

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <div className={styles.eyebrowRow}>
          <span className={styles.eyebrow}>{profileCopy.myEyebrow}</span>
          <BadgePill tone="info">Private Owner View</BadgePill>
        </div>

        <div className={styles.titleRow}>
          <div>
            <h1 className={styles.title}>My Profile</h1>
            <p className={styles.mutedBody}>
              Authenticated player identity, balances, progression, statistics,
              inventory, and private account details.
            </p>
          </div>

          <div className={styles.actionsRow}>
            <ButtonLink
              href={`/players/${encodeURIComponent(pub.handle)}`}
              variant="secondary"
              size="sm"
            >
              View Public Profile
            </ButtonLink>
            <ButtonLink href="/arena" variant="primary" size="sm">
              Open Arena
            </ButtonLink>
            <Button variant="ghost" size="sm" onClick={logoutMockSession}>
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <ComicPanelCard variant="accent">
        <div className={styles.heroInner}>
          <div className={styles.identityBand}>
            <div className={styles.identityMain}>
              <Image
                src={pub.avatarSrc}
                alt={pub.displayName}
                width={68}
                height={68}
                className={styles.avatarImg}
              />
              <div className={styles.identityCopy}>
                <div className={styles.inlinePills}>
                  <BadgePill tone="official">
                    {formatLevelTitleBadge(pub.unlockedLevel, pub.levelTitle)}
                  </BadgePill>
                  <BadgePill tone="default">Owner Session</BadgePill>
                </div>
                <h2 className={styles.playerTitle}>{pub.displayName}</h2>
                <span className={styles.handleMeta}>@{pub.handle}</span>
              </div>
            </div>
          </div>

          <div className={styles.characterTeamGrid}>
            <div className={styles.subIdentityBox}>
              {pub.character ? (
                <>
                  <Image
                    src={pub.character.artworkSrc}
                    alt={pub.character.name}
                    width={52}
                    height={52}
                    className={styles.artThumb}
                  />
                  <div className={styles.subBoxCopy}>
                    <span className={styles.boxKicker}>Character Identity</span>
                    <span className={styles.boxHeading}>{pub.character.name}</span>
                    <span className={styles.boxMeta}>{pub.character.archetype}</span>
                    <span className={styles.boxMeta}>{pub.character.shortDescription}</span>
                  </div>
                </>
              ) : (
                <div className={styles.subBoxCopy}>
                  <span className={styles.boxKicker}>Character Identity</span>
                  <span className={styles.boxHeading}>Character Pending</span>
                  <span className={styles.boxMeta}>
                    Complete onboarding to confirm your Yuvaan character.
                  </span>
                </div>
              )}
            </div>

            <div className={styles.subIdentityBox}>
              {pub.team ? (
                <>
                  <Image
                    src={pub.team.crestSrc}
                    alt={pub.team.name}
                    width={52}
                    height={52}
                    className={styles.artThumb}
                  />
                  <div className={styles.subBoxCopy}>
                    <span className={styles.boxKicker}>Team Membership</span>
                    <span className={styles.boxHeading}>
                      {formatTeamDisplayName(pub.team.name)}
                    </span>
                    <span className={styles.boxMeta}>
                      Team Rank{" "}
                      {pub.team.rank !== null ? `#${pub.team.rank}` : "Unranked"}{" "}
                      · {pub.team.memberCount} Members
                    </span>
                    <Link href="/factions" className={styles.boxLink}>
                      Open Team Hub
                    </Link>
                  </div>
                </>
              ) : (
                <div className={styles.subBoxCopy}>
                  <span className={styles.boxKicker}>Team Membership</span>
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

      <DualCurrencyBadges
        mode="cards"
        balances={{
          officialPoints: pub.officialPoints,
          redeemablePoints: myProfile.redeemablePoints,
        }}
      />

      <ComicPanelCard compact>
        <div className={styles.creditsStrip}>
          <div className={styles.creditsLeft}>
            <span className={styles.boxKicker}>Arena Play Attempts</span>
            <div className={styles.creditsValueRow}>
              <span className={`${styles.creditsCount} tabular-nums`}>
                {myProfile.availableCredits}{" "}
                {myProfile.availableCredits === 1 ? "Credit" : "Credits"}
              </span>
              <CreditPips count={myProfile.availableCredits} />
              <BadgePill
                tone={myProfile.availableCredits > 0 ? "info" : "warning"}
              >
                {myProfile.availableCredits > 0
                  ? "Credited Attempts Ready"
                  : "Decorative Mode Only"}
              </BadgePill>
            </div>
            <p className={styles.boxMeta}>
              1 Game Credit = 1 credited attempt. Separate from Official
              Competition Points and Redeemable Game Points.
            </p>
          </div>
          <ButtonLink
            href="/store"
            variant="redeemable"
            size="sm"
            trailingIcon={<ArrowRightIcon size={16} />}
          >
            <StoreIcon style={{ width: 15, height: 15 }} />
            <span>Visit Game Store</span>
          </ButtonLink>
        </div>
      </ComicPanelCard>

      <div className={styles.twoColGrid}>
        <ComicPanelCard>
          <div className={styles.panelInner}>
            <div className={styles.panelHeader}>
              <h2 className={styles.sectionTitle}>Individual &amp; Official Standing</h2>
              <BadgePill tone="official">Official Only</BadgePill>
            </div>
            <div className={styles.officialValue}>
              {formatNumber(pub.officialPoints)} pts
            </div>
            <div className={styles.statRows}>
              <div className={styles.statRow}>
                <span>Overall Individual Rank</span>
                <strong>
                  {pub.overallRank !== null ? `#${pub.overallRank}` : "Unranked"}
                </strong>
              </div>
              <div className={styles.statRow}>
                <span>Unlocked Campus Level</span>
                <strong>
                  {formatLevelContextTag(pub.unlockedLevel, pub.levelTitle)}
                </strong>
              </div>
            </div>
            <Link href="/leaderboards" className={styles.boxLink}>
              View Leaderboards
            </Link>
          </div>
        </ComicPanelCard>

        <ComicPanelCard>
          <div className={styles.panelInner}>
            <div className={styles.panelHeader}>
              <h2 className={styles.sectionTitle}>Team Standing &amp; Contribution</h2>
              <FactionIcon
                style={{ width: 18, height: 18, color: "var(--currency-official)" }}
              />
            </div>

            {pub.team ? (
              <>
                <div className={styles.statRows}>
                  <div className={styles.statRow}>
                    <span>Team Standing</span>
                    <strong>
                      {formatTeamDisplayName(pub.team.name)} (
                      {pub.team.rank !== null ? `#${pub.team.rank}` : "Unranked"})
                    </strong>
                  </div>
                  <div className={styles.statRow}>
                    <span>Team Combined Official Score</span>
                    <strong>{formatNumber(pub.team.totalOfficialPoints)} pts</strong>
                  </div>
                  <div className={styles.statRow}>
                    <span>Your Rank Within Team</span>
                    <strong>
                      {pub.team.memberTeamRank !== null
                        ? `#${pub.team.memberTeamRank} of ${pub.team.memberCount}`
                        : "Not Ranked"}
                    </strong>
                  </div>
                  <div className={styles.statRow}>
                    <span>Your Contribution Share (Illustrative)</span>
                    <strong>{formatSharePercent(pub.team.contributionPercent)}</strong>
                  </div>
                </div>
                <ProgressMeter
                  value={pub.team.contributionPercent}
                  max={100}
                  tone="official"
                  label="Your share of team official competition points"
                />
              </>
            ) : (
              <div className={styles.emptyNotice}>
                Team assignment is currently <strong>Team Pending</strong>. Your
                team contribution summary will appear once teams are assigned.
              </div>
            )}
          </div>
        </ComicPanelCard>
      </div>

      <LevelCapMeter
        levelInfo={myProfile.levelInfo}
        officialPoints={pub.officialPoints}
        onScanQrClick={openQrModal}
      />

      <ComicPanelCard>
        <div className={styles.panelInner}>
          <div className={styles.panelHeader}>
            <h2 className={styles.sectionTitle}>Unlocked Levels (LVL 0–6)</h2>
            <BadgePill tone="official">
              <LevelIcon style={{ width: 13, height: 13 }} />
              <span>LVL {pub.unlockedLevel} / 6</span>
            </BadgePill>
          </div>
          <LevelProgressionRail
            currentLevel={pub.unlockedLevel}
            tiers={levelTiers}
          />
          <Link href="/levels" className={styles.boxLink}>
            Open Levels &amp; Campus QR Quest
          </Link>
        </div>
      </ComicPanelCard>

      <ComicPanelCard>
        <div className={styles.panelInner}>
          <div className={styles.panelHeader}>
            <h2 className={styles.sectionTitle}>Game Statistics &amp; Personal Bests</h2>
            <BadgePill tone="default">
              <ArenaIcon style={{ width: 13, height: 13 }} />
              <span>Illustrative</span>
            </BadgePill>
          </div>

          {pub.gameStats.length === 0 ? (
            <div className={styles.emptyNotice}>
              No game statistics or personal bests logged yet. Launch any
              mini-game in Arena to start recording runs.
            </div>
          ) : (
            <div className={styles.gamesGrid}>
              {pub.gameStats.map((stat) => (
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
                      Best (Credited):{" "}
                      {stat.personalBestScore !== null
                        ? formatNumber(stat.personalBestScore)
                        : "None"}
                    </span>
                    <span className={styles.gameStatLine}>
                      Runs: {stat.runsLogged} ({stat.creditedRuns ?? 0} credited ·{" "}
                      {stat.decorativeRuns ?? 0} decorative)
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
            <h2 className={styles.sectionTitle}>Achievements</h2>
            <BadgePill tone={earnedCount > 0 ? "success" : "default"}>
              {earnedCount} / {pub.achievements.length} Earned
            </BadgePill>
          </div>

          {earnedCount === 0 ? (
            <div className={styles.emptyNotice}>
              No achievements unlocked yet. Upcoming milestones are listed below.
            </div>
          ) : null}

          <div className={styles.achievementsGrid}>
            {pub.achievements.map((achievement) => (
              <div
                key={achievement.id}
                className={`${styles.achievementItem} ${
                  achievement.unlocked ? styles.achievementUnlocked : ""
                }`.trim()}
              >
                <div className={styles.achievementTop}>
                  <span className={styles.achievementTitle}>
                    {achievement.title}
                  </span>
                  <BadgePill tone={achievement.unlocked ? "success" : "default"}>
                    {achievement.unlocked ? "Unlocked" : "Locked"}
                  </BadgePill>
                </div>
                <p className={styles.achievementDesc}>{achievement.description}</p>
              </div>
            ))}
          </div>
          <p className={styles.disclaimer}>
            {profileCopy.statsAchievementDisclaimer}
          </p>
        </div>
      </ComicPanelCard>

      <div className={styles.twoColGrid}>
        <ComicPanelCard>
          <div className={styles.panelInner}>
            <div className={styles.panelHeader}>
              <h2 className={styles.sectionTitle}>Inventory Overview</h2>
              <BadgePill tone="info">Owner Only</BadgePill>
            </div>

            {myProfile.inventoryItems.length === 0 ? (
              <div className={styles.emptyNotice}>
                No redeemed store rewards or coupons in your inventory yet. Visit
                the Game Store to browse rewards with Redeemable Game Points.
              </div>
            ) : (
              <div className={styles.inventoryList}>
                {myProfile.inventoryItems.map((item) => (
                  <div key={item.id} className={styles.inventoryRow}>
                    <div>
                      <div className={styles.inventoryTitle}>{item.title}</div>
                      <div className={styles.inventoryCat}>
                        {item.category} · {item.acquiredAtLabel}
                      </div>
                      {item.detailNote ? (
                        <div className={styles.inventoryDetail}>
                          {item.detailNote}
                        </div>
                      ) : null}
                      {item.category === "Event Ticket" ? (
                        <Link
                          href={`/tickets/${encodeURIComponent(item.id)}`}
                          className={styles.boxLink}
                        >
                          Open Venue Ticket →
                        </Link>
                      ) : null}
                    </div>
                    <div className={styles.actionsRow}>
                      <BadgePill tone="redeemable">{item.statusLabel}</BadgePill>
                      {item.category !== "Event Ticket" ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedVoucherItem(item)}
                        >
                          {REWARD_VOUCHER_COPY.viewVoucherAction}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className={styles.actionsRow}>
              <Link href="/tickets" className={styles.boxLink}>
                Open My Tickets
              </Link>
              <Link href="/store" className={styles.boxLink}>
                Open Game Store
              </Link>
              <Link href="/events" className={styles.boxLink}>
                Browse Events
              </Link>
            </div>
            <p className={styles.disclaimer}>{profileCopy.inventoryDisclaimer}</p>
          </div>
        </ComicPanelCard>

        <ComicPanelCard>
          <div className={styles.panelInner}>
            <div className={styles.panelHeader}>
              <h2 className={styles.sectionTitle}>Account Contact</h2>
              <BadgePill tone="info">
                <UserIcon style={{ width: 13, height: 13 }} />
                <span>Private</span>
              </BadgePill>
            </div>
            <div className={styles.statRows}>
              <div className={styles.statRow}>
                <span>College Email</span>
                <strong>
                  {myProfile.email ?? "Unavailable in mock session ([OPEN DECISION])"}
                </strong>
              </div>
              <div className={styles.statRow}>
                <span>Phone Number</span>
                <strong>
                  {myProfile.phone ?? "Unavailable in mock session ([OPEN DECISION])"}
                </strong>
              </div>
            </div>
            <p className={styles.disclaimer}>
              Private contact details, Redeemable Game Points, Game Credits, and
              inventory remain hidden on public profiles (/players/[playerId]).
            </p>
          </div>
        </ComicPanelCard>
      </div>

      <ComicPanelCard>
        <RecentActivityList items={recentActivity} />
      </ComicPanelCard>

      <RewardVoucherDrawer
        item={selectedVoucherItem}
        reducedMotion={reducedMotion}
        onClose={() => setSelectedVoucherItem(null)}
      />
    </div>
  );
}
