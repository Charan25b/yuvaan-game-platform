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
  PlayerSessionSnapshot,
} from "@/types/platform";

/**
 * Leaderboards & Teams Service Boundary.
 * Replace deriveLeaderboardData calls with paginated server queries without modifying UI views.
 */
export function getLeaderboardsData(
  snapshot: PlayerSessionSnapshot,
  isLeaderboardEmpty: boolean
) {
  return deriveLeaderboardData(snapshot, isLeaderboardEmpty);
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
