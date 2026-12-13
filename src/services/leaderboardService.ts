import { validatePlayerCharacterTeamAssignment } from "@/mock-data/characterTeamMapping";
import {
  getTeamHubCharacter,
  ILLUSTRATIVE_FACTIONS,
  TEAM_HUB_COPY,
} from "@/mock-data/fixtures/factions.fixture";
import {
  deriveLeaderboardData,
  LEADERBOARDS_PAGE_COPY,
} from "@/mock-data/fixtures/leaderboard.fixture";
import type {
  FactionId,
  FactionSummary,
  LeaderboardRosterMember,
  PlayerSessionSnapshot,
} from "@/types/platform";

export interface HomePlayerStandingSummary {
  officialPoints: number;
  individualRank: number | null;
  team: {
    id: FactionId;
    name: string;
    crestSrc: string;
    rank: number | null;
    totalOfficialPoints: number | null;
    playerContributionPoints: number;
  } | null;
}

/**
 * Leaderboards & Teams Service Boundary.
 * Replace deriveLeaderboardData calls with paginated server queries without modifying UI views.
 */
export function getLeaderboardsData(
  snapshot: PlayerSessionSnapshot,
  isLeaderboardEmpty: boolean,
  rosterOverride?: readonly LeaderboardRosterMember[]
) {
  return deriveLeaderboardData(snapshot, isLeaderboardEmpty, rosterOverride);
}

/**
 * Derives Home Dashboard individual rank, Official Points, and team standings
 * from the exact same `deriveLeaderboardData` source of truth used by Leaderboards & Team Hub.
 */
export function getHomePlayerStanding(
  snapshot: PlayerSessionSnapshot,
  isLeaderboardEmpty: boolean = false
): HomePlayerStandingSummary {
  if (!snapshot.isAuthenticated || !snapshot.player) {
    return {
      officialPoints: 0,
      individualRank: null,
      team: null,
    };
  }

  const officialPoints = snapshot.balances.officialPoints;
  const { currentUserStanding, myTeamBreakdown } = deriveLeaderboardData(
    snapshot,
    isLeaderboardEmpty
  );

  let team: HomePlayerStandingSummary["team"] = null;
  if (myTeamBreakdown) {
    team = {
      id: myTeamBreakdown.team.id,
      name: myTeamBreakdown.team.name,
      crestSrc: myTeamBreakdown.team.crestSrc,
      rank: myTeamBreakdown.team.rank,
      totalOfficialPoints: myTeamBreakdown.team.totalOfficialPoints,
      playerContributionPoints:
        myTeamBreakdown.currentUserContribution?.officialPoints ?? officialPoints,
    };
  } else {
    const validation = validatePlayerCharacterTeamAssignment(snapshot.player, {
      requireAssignment: true,
    });
    if (validation.ok) {
      const teamMeta = getAssignedTeamForPlayer(validation.assignment.teamId);
      if (teamMeta) {
        team = {
          id: teamMeta.id,
          name: teamMeta.name,
          crestSrc: teamMeta.crestSrc,
          rank: null,
          totalOfficialPoints: null,
          playerContributionPoints: officialPoints,
        };
      }
    }
  }

  return {
    officialPoints,
    individualRank: currentUserStanding?.entry?.rank ?? null,
    team,
  };
}

export function getLeaderboardsCopy() {
  return LEADERBOARDS_PAGE_COPY;
}

export function getTeamsCatalog(): FactionSummary[] {
  return ILLUSTRATIVE_FACTIONS;
}

export function getAssignedTeamForPlayer(
  factionId: FactionId | null | undefined
): FactionSummary | null {
  if (!factionId) {
    return null;
  }
  return ILLUSTRATIVE_FACTIONS.find((team) => team.id === factionId) ?? null;
}

export function getTeamHubOverviewCopy() {
  return TEAM_HUB_COPY;
}

export function getTeamCharacterPreview(factionId: FactionId) {
  return getTeamHubCharacter(factionId);
}
