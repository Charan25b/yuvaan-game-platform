import { ILLUSTRATIVE_LEVEL_TIERS } from "@/mock-data/fixtures/levels.fixture";
import {
  PROFILE_COPY,
  resolveMyProfileData,
  resolvePublicPlayerProfile,
} from "@/mock-data/fixtures/profile.fixture";
import type {
  GameRunStatEntry,
  MyProfileData,
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  PublicPlayerProfileData,
} from "@/types/platform";

/**
 * Player Profile Service Boundary (Public & Owner).
 * Replace mock derivation helpers with authenticated owner fetch vs. public profile endpoint.
 */
export function getProfileCopy() {
  return PROFILE_COPY;
}

export function getProfileLevelTiers() {
  return ILLUSTRATIVE_LEVEL_TIERS;
}

export function getPublicProfile(
  playerParam: string,
  snapshot: PlayerSessionSnapshot,
  isLeaderboardEmpty: boolean,
  gameStatsBySlug: Record<string, GameRunStatEntry>
): PublicPlayerProfileData | null {
  return resolvePublicPlayerProfile(
    playerParam,
    snapshot,
    isLeaderboardEmpty,
    gameStatsBySlug
  );
}

export function getOwnerProfile(
  snapshot: PlayerSessionSnapshot,
  isLeaderboardEmpty: boolean,
  inventoryItems: OwnerInventoryItem[],
  gameStatsBySlug: Record<string, GameRunStatEntry>
): MyProfileData | null {
  return resolveMyProfileData(
    snapshot,
    isLeaderboardEmpty,
    inventoryItems,
    gameStatsBySlug
  );
}
