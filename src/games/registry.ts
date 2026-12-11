import type { GameAdapterSpec } from "@/types/platform";

/**
 * Adapter registry separating self-contained mini-game modules from global platform state.
 * Real game modules (dynamic imports or future iframe descriptors) plug in per slug here.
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
