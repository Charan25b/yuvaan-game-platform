import { ILLUSTRATIVE_GAMES } from "@/mock-data/fixtures/games.fixture";
import type {
  DevPresetId,
  GameAdapterSpec,
  MiniGameCatalogItem,
} from "@/types/platform";

/**
 * Registry contract separating self-contained mini-games from global platform state.
 * Real game modules (dynamic imports or future iframe descriptors) plug in per slug here.
 */
export function getRegisteredGame(slug: string): MiniGameCatalogItem | null {
  return ILLUSTRATIVE_GAMES.find((game) => game.slug === slug) ?? null;
}

export function listRegisteredGames(): MiniGameCatalogItem[] {
  return ILLUSTRATIVE_GAMES;
}

/**
 * Shared personal-best masking rule across Home and Arena so logged-out and zero-state views match.
 */
export function listGamesForSession(
  isAuthenticated: boolean,
  presetId: DevPresetId
): MiniGameCatalogItem[] {
  const hidePersonalBest = !isAuthenticated || presetId === "empty-zero-state";
  return ILLUSTRATIVE_GAMES.map((game) => ({
    ...game,
    personalBestScore: hidePersonalBest ? null : game.personalBestScore,
  }));
}

/**
 * Returns the adapter descriptor and declared runtime capabilities for a registered game slug.
 * Currently all slugs mount the isolated Temporary Mock Adapter until real game sources arrive.
 */
export function getGameAdapterSpec(slug: string): GameAdapterSpec {
  return {
    slug,
    adapterLabel: "Temporary Mock Test Adapter",
    isTemporaryMockAdapter: true,
    capabilities: {
      kind: "dynamic-module",
      supportsPause: true,
      supportsMute: true,
      supportsProgress: true,
      preferredStageMode: "fullscreen",
    },
  };
}
