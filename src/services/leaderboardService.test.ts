import { describe, expect, it } from "vitest";
import { validateLeaderboardFixtureConsistency } from "@/mock-data/fixtures/leaderboard.fixture";
import { simulateMockStoreRedemption } from "@/mock-data/mockClient";
import { createSessionCoordinator } from "@/mock-data/sessionCoordinator";
import { UNAUTHENTICATED_SESSION_SNAPSHOT } from "@/mock-data/sessionDefaults";
import {
  getAssignedTeamForPlayer,
  getHomePlayerStanding,
  getLeaderboardsData,
} from "@/services/leaderboardService";
import type { GlobalLevel, PlayerSessionSnapshot } from "@/types/platform";

function buildSessionSnapshot(
  overrides: Partial<PlayerSessionSnapshot> = {},
): PlayerSessionSnapshot {
  const level: GlobalLevel = overrides.levelInfo?.currentLevel ?? 3;
  const officialPoints = overrides.balances?.officialPoints ?? 1120;
  const caps: Record<GlobalLevel, number | null> = {
    0: 0,
    1: 500,
    2: 1000,
    3: 1500,
    4: 2000,
    5: 3000,
    6: null,
  };
  const cap = caps[level];

  return {
    isAuthenticated: true,
    hasCompletedOnboarding: true,
    player: {
      id: "stu-103",
      handle: "cipher_knight",
      displayName: "Player 18",
      avatarSrc: "/assets/avatar-adventurer.svg",
      characterId: "kaelen",
      characterName: "Character A",
      factionId: "ember-forge",
      factionName: "Team 1",
      // Deliberately keep stale preset metadata to verify Home ignores stale values
      individualRank: 99,
      factionContributionPoints: 123,
      ...overrides.player,
    },
    balances: {
      officialPoints,
      redeemablePoints: 345,
      ...overrides.balances,
    },
    availableCredits: 5,
    levelInfo: {
      currentLevel: level,
      levelTitle: `Level ${level}`,
      officialScoreCap: cap,
      remainingCapRoom: cap === null ? null : Math.max(0, cap - officialPoints),
      isCapReached: level > 0 && cap !== null && officialPoints >= cap,
      isOfficialScoringUnlocked: level > 0,
      ...overrides.levelInfo,
    },
    ...overrides,
  };
}

describe("Home Dashboard & Leaderboard consistency", () => {
  it("matches session Official Points, leaderboard rank, team total, and team rank while ignoring stale preset fields", () => {
    const snapshot = buildSessionSnapshot({
      balances: { officialPoints: 1420, redeemablePoints: 500 },
    });

    const homeStanding = getHomePlayerStanding(snapshot, false);
    const lbData = getLeaderboardsData(snapshot, false);

    expect(homeStanding.officialPoints).toBe(snapshot.balances.officialPoints);
    expect(homeStanding.officialPoints).toBe(1420);
    // Must not read stale individualRank: 99 or factionContributionPoints: 123
    expect(homeStanding.individualRank).toBe(lbData.currentUserStanding?.entry?.rank);
    expect(homeStanding.individualRank).not.toBe(99);
    expect(homeStanding.team?.rank).toBe(lbData.myTeamBreakdown?.team.rank);
    expect(homeStanding.team?.totalOfficialPoints).toBe(
      lbData.myTeamBreakdown?.team.totalOfficialPoints,
    );
    expect(homeStanding.team?.playerContributionPoints).toBe(1420);
    expect(homeStanding.team?.playerContributionPoints).toBe(
      lbData.myTeamBreakdown?.currentUserContribution?.officialPoints,
    );
  });

  it("ensures team total equals exact 1:1 sum of members' Official Points across fixtures and live updates", () => {
    expect(validateLeaderboardFixtureConsistency().isConsistent).toBe(true);

    const snapshot = buildSessionSnapshot({
      player: {
        id: "stu-new-member",
        handle: "brand_new_member",
        displayName: "New Member",
        avatarSrc: "/assets/avatar-scholar.svg",
        characterId: "vorn",
        characterName: "Character C",
        factionId: "verdant-pact",
        factionName: "Team 3",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: { officialPoints: 6000, redeemablePoints: 9999 },
      levelInfo: {
        currentLevel: 6,
        levelTitle: "Level 6",
        officialScoreCap: null,
        remainingCapRoom: null,
        isCapReached: false,
        isOfficialScoringUnlocked: true,
      },
    });

    const lbData = getLeaderboardsData(snapshot, false);
    const homeStanding = getHomePlayerStanding(snapshot, false);

    // Base verdant-pact is 12,700; +6,000 from new member = 18,700 (overtakes Team 1's 18,420 for #1!)
    expect(lbData.teamEntries).toHaveLength(4);
    const verdantTeam = lbData.teamEntries.find((team) => team.id === "verdant-pact")!;
    const memberSum = verdantTeam.allMembers.reduce(
      (sum, member) => sum + member.officialPoints,
      0,
    );
    expect(verdantTeam.totalOfficialPoints).toBe(memberSum);
    expect(verdantTeam.totalOfficialPoints).toBe(18700);
    expect(verdantTeam.rank).toBe(1);

    expect(homeStanding.team?.rank).toBe(1);
    expect(homeStanding.team?.totalOfficialPoints).toBe(18700);
    expect(homeStanding.team?.playerContributionPoints).toBe(6000);
  });

  it("updates Home and Leaderboard together after credited settlement and excludes Redeemable Points & decorative Showcase Scores", async () => {
    const coordinator = createSessionCoordinator({
      authorizeLaunch: async (mode) => ({ grantedMode: mode }),
      processStoreRedemption: simulateMockStoreRedemption,
    });

    // Level 6 @novice_live in Team 2 (base total 14,475) starting at 0 Official, high Redeemable
    coordinator.resetSession({
      snapshot: buildSessionSnapshot({
        player: {
          id: "stu-live-1",
          handle: "novice_live",
          displayName: "Live Tester",
          avatarSrc: "/assets/avatar-ranger.svg",
          characterId: "lyra",
          characterName: "Character B",
          factionId: "astral-weave",
          factionName: "Team 2",
          individualRank: null,
          factionContributionPoints: 0,
        },
        balances: { officialPoints: 0, redeemablePoints: 50000 },
        availableCredits: 4,
        levelInfo: {
          currentLevel: 6,
          levelTitle: "Level 6",
          officialScoreCap: null,
          remainingCapRoom: null,
          isCapReached: false,
          isOfficialScoringUnlocked: true,
        },
      }),
    });

    // 1. Before gameplay: 50,000 Redeemable must NOT rank player or raise team total
    const initialHome = getHomePlayerStanding(coordinator.getState().snapshot, false);
    const initialLb = getLeaderboardsData(coordinator.getState().snapshot, false);
    expect(initialHome.officialPoints).toBe(0);
    expect(initialHome.individualRank).toBeNull();
    expect(initialLb.currentUserStanding?.entry).toBeNull();
    expect(initialHome.team?.totalOfficialPoints).toBe(14475);
    expect(initialHome.team?.rank).toBe(2);

    // 2. Decorative gameplay with high Showcase score must NOT affect Official rank or team totals
    const decLaunch = await coordinator.launchGameAttempt("sky-dash", "decorative");
    expect(decLaunch.ok).toBe(true);
    if (!decLaunch.ok) return;
    const decSettle = coordinator.completeGameAttempt(decLaunch.attemptId, 9500);
    expect(decSettle.ok).toBe(true);
    expect(getHomePlayerStanding(coordinator.getState().snapshot, false)).toEqual(
      initialHome,
    );

    // 3. Credited gameplay (+4,000 Official) updates Home & Leaderboards identically
    const credLaunch = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(credLaunch.ok).toBe(true);
    if (!credLaunch.ok) return;
    const credSettle = coordinator.completeGameAttempt(credLaunch.attemptId, 4000);
    expect(credSettle.ok).toBe(true);

    const updatedSnapshot = coordinator.getState().snapshot;
    const updatedHome = getHomePlayerStanding(updatedSnapshot, false);
    const updatedLb = getLeaderboardsData(updatedSnapshot, false);

    // Astral Weave total moves 14,475 + 4,000 = 18,475 -> rises to #1 ahead of 18,420!
    expect(updatedHome.officialPoints).toBe(4000);
    expect(updatedHome.individualRank).toBe(updatedLb.currentUserStanding?.entry?.rank);
    expect(updatedHome.individualRank).not.toBeNull();
    expect(updatedHome.team?.rank).toBe(1);
    expect(updatedHome.team?.rank).toBe(updatedLb.myTeamBreakdown?.team.rank);
    expect(updatedHome.team?.totalOfficialPoints).toBe(18475);
    expect(updatedHome.team?.totalOfficialPoints).toBe(
      updatedLb.myTeamBreakdown?.team.totalOfficialPoints,
    );
    expect(updatedHome.team?.playerContributionPoints).toBe(4000);
  });

  it("handles unauthenticated guests, invalid/unassigned Team fallbacks, 4-Team consistency, empty leaderboards, and alphabetical tie-breakers", () => {
    // 1. Unauthenticated / missing player
    const guestHome = getHomePlayerStanding(UNAUTHENTICATED_SESSION_SNAPSHOT, false);
    expect(guestHome).toEqual({
      officialPoints: 0,
      individualRank: null,
      team: null,
    });

    // 2. Corrupted/contradictory Team (`factionId: null` on `kaelen`) is excluded from Team totals while individual rank stays bounded
    const invalidAssignmentSnapshot = buildSessionSnapshot({
      player: {
        id: "stu-solo",
        handle: "solo_player",
        displayName: "Solo Player",
        avatarSrc: "/assets/avatar-adventurer.svg",
        characterId: "kaelen",
        characterName: "Character A",
        factionId: null,
        factionName: "Team Pending",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: { officialPoints: 1480, redeemablePoints: 10 },
    });
    const invalidHome = getHomePlayerStanding(invalidAssignmentSnapshot, false);
    const invalidLb = getLeaderboardsData(invalidAssignmentSnapshot, false);
    expect(invalidHome.team).toBeNull();
    expect(invalidLb.myTeamBreakdown).toBeNull();
    expect(invalidLb.teamEntries.find((t) => t.id === "ember-forge")?.totalOfficialPoints).toBe(
      18420,
    );
    expect(invalidHome.individualRank).toBe(invalidLb.currentUserStanding?.entry?.rank);

    // 2b. Valid Team 4 (nyx -> cobalt-crest) resolves accurately in all 4-Team views
    const team4Snapshot = buildSessionSnapshot({
      player: {
        id: "stu-t4",
        handle: "scout_t4",
        displayName: "Team 4 Contender",
        avatarSrc: "/assets/avatar-ranger.svg",
        characterId: "nyx",
        characterName: "Character D",
        factionId: "cobalt-crest",
        factionName: "Team 4",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: { officialPoints: 900, redeemablePoints: 0 },
    });
    const team4Home = getHomePlayerStanding(team4Snapshot, false);
    const team4Lb = getLeaderboardsData(team4Snapshot, false);
    expect(team4Home.team?.id).toBe("cobalt-crest");
    expect(team4Home.team?.name).toBe("Team 4");
    expect(team4Home.team?.totalOfficialPoints).toBe(6760);
    expect(team4Lb.myTeamBreakdown?.team.id).toBe("cobalt-crest");

    // 3. Tie-breaking matches individual leaderboard alphabetical handle ordering
    // Roster has `forge_archer` at 1480 pts (#10). `aaa_tied` (< forge_archer) ranks ahead; `zzz_tied` (>) ranks behind.
    const lowHandleSnapshot = buildSessionSnapshot({
      player: {
        id: "stu-tie-a",
        handle: "aaa_tied_player",
        displayName: "Tie A",
        avatarSrc: "/assets/avatar-adventurer.svg",
        factionId: "ember-forge",
        factionName: "Team 1",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: { officialPoints: 1480, redeemablePoints: 0 },
    });
    const highHandleSnapshot = buildSessionSnapshot({
      player: {
        id: "stu-tie-z",
        handle: "zzz_tied_player",
        displayName: "Tie Z",
        avatarSrc: "/assets/avatar-adventurer.svg",
        factionId: "ember-forge",
        factionName: "Team 1",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: { officialPoints: 1480, redeemablePoints: 0 },
    });

    const lowHome = getHomePlayerStanding(lowHandleSnapshot, false);
    const lowLb = getLeaderboardsData(lowHandleSnapshot, false);
    const highHome = getHomePlayerStanding(highHandleSnapshot, false);
    const highLb = getLeaderboardsData(highHandleSnapshot, false);

    expect(lowHome.individualRank).toBe(lowLb.currentUserStanding?.entry?.rank);
    expect(highHome.individualRank).toBe(highLb.currentUserStanding?.entry?.rank);
    expect(lowHome.individualRank).toBeLessThan(highHome.individualRank!);

    // 4. Empty leaderboard mode keeps team identity while masking rank & combined totals safely
    const emptySnapshot = buildSessionSnapshot();
    const emptyLbHome = getHomePlayerStanding(emptySnapshot, true);
    const emptyLbData = getLeaderboardsData(emptySnapshot, true);
    const assignedTeam = getAssignedTeamForPlayer(emptySnapshot.player?.factionId);
    expect(emptyLbHome).toEqual({
      officialPoints: 1120,
      individualRank: null,
      team: {
        id: "ember-forge",
        name: "Team 1",
        crestSrc: "/assets/crest-ember.svg",
        rank: null,
        totalOfficialPoints: null,
        playerContributionPoints: 1120,
      },
    });
    expect(emptyLbData.teamEntries).toEqual([]);
    expect(emptyLbData.myTeamBreakdown).toBeNull();
    expect(assignedTeam).toMatchObject({ id: "ember-forge", name: "Team 1" });
    expect(getAssignedTeamForPlayer(null)).toBeNull();
  });
});
