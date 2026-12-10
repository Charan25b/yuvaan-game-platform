import type {
  LiveCompetitionBannerData,
  PlatformStatsSummary,
} from "@/types/platform";

export const HOME_LIVE_COMPETITION_BANNER: LiveCompetitionBannerData = {
  badgeLabel: "Live Event",
  title: "Final Live Competition — Details Coming Soon",
  summary:
    "Schedule, qualification rules, and live arena format will be announced here ahead of the finale.",
};

/** Illustrative mock platform metrics only — not live backend telemetry. */
export const HOME_PLATFORM_STATS: PlatformStatsSummary = {
  registeredPlayers: 412,
  gamesPlayed: 2890,
  combinedPlayerScore: 314850,
  disclaimer: "Illustrative mock stats",
};
