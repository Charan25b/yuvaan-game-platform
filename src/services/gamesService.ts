import { getGameAdapterSpec } from "@/games/registry";
import { ILLUSTRATIVE_GAMES } from "@/mock-data/fixtures/games.fixture";
import { buildMockRunOutcome } from "@/mock-data/mockClient";
import type {
  GameAdapterSpec,
  GameRunMode,
  GameRunStatEntry,
  MiniGameCatalogItem,
  MockRunOutcomeSummary,
  PlayerSessionSnapshot,
} from "@/types/platform";

export const DEFAULT_STAGE_INIT_TIMEOUT_MS = 10_000;

/**
 * Games & Gameplay Adapter Service Boundary.
 * Supplies catalog items with dynamic session personal bests and adapter metadata.
 */
export function getArenaGamesForPlayer(
  isAuthenticated: boolean,
  gameStatsBySlug: Record<string, GameRunStatEntry> = {}
): MiniGameCatalogItem[] {
  return ILLUSTRATIVE_GAMES.map((game) => ({
    ...game,
    personalBestScore: isAuthenticated
      ? (gameStatsBySlug[game.slug]?.personalBestScore ?? null)
      : null,
  }));
}

export function getPlayableGameMeta(slug: string): MiniGameCatalogItem | null {
  return ILLUSTRATIVE_GAMES.find((game) => game.slug === slug) ?? null;
}

export function getPlayableGameAdapter(slug: string): GameAdapterSpec {
  const spec = getGameAdapterSpec(slug);
  return {
    ...spec,
    initTimeoutMs: spec.initTimeoutMs ?? DEFAULT_STAGE_INIT_TIMEOUT_MS,
  };
}

export function buildRunOutcomeView(
  snapshot: PlayerSessionSnapshot,
  rawRunScore: number,
  runMode: GameRunMode
): MockRunOutcomeSummary {
  return buildMockRunOutcome(snapshot, rawRunScore, runMode);
}
