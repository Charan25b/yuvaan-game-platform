import type { PlayerSessionSnapshot } from "@/types/platform";

/**
 * Production-safe unauthenticated baseline session snapshot.
 * Contains zero mock student identities, balances, or dev preset state.
 */
export const UNAUTHENTICATED_SESSION_SNAPSHOT: PlayerSessionSnapshot = {
  isAuthenticated: false,
  hasCompletedOnboarding: false,
  player: null,
  balances: {
    officialPoints: 0,
    redeemablePoints: 0,
  },
  availableCredits: 0,
  levelInfo: {
    currentLevel: 0,
    levelTitle: "Campus Drifter",
    officialScoreCap: 0,
    remainingCapRoom: 0,
    isCapReached: false,
    isOfficialScoringUnlocked: false,
  },
};
