import { ILLUSTRATIVE_GAMES } from "@/mock-data/fixtures/games.fixture";
import type { MiniGameCatalogItem } from "@/types/platform";

/**
 * Registry contract separating self-contained mini-games from global platform state.
 * Independent game modules plug in here during Phases 3 & 4 via next/dynamic ({ ssr: false }).
 */
export function getRegisteredGame(slug: string): MiniGameCatalogItem | null {
  return ILLUSTRATIVE_GAMES.find((game) => game.slug === slug) ?? null;
}

export function listRegisteredGames(): MiniGameCatalogItem[] {
  return ILLUSTRATIVE_GAMES;
}
