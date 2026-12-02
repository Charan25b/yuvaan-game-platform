import type { MiniGameCatalogItem } from "@/types/platform";

/** Illustrative launch mini-game lineup — final games remain [OPEN DECISION]. */
export const ILLUSTRATIVE_GAMES: MiniGameCatalogItem[] = [
  {
    slug: "tower-stack",
    title: "Citadel Stack",
    tagline: "Time each falling block to build the highest spire.",
    tags: ["Timing", "Single-Tap"],
    estimatedPlaytime: "45–90s",
    personalBestScore: 760,
    isPlayableAtAnyLevel: true,
  },
  {
    slug: "quick-tap",
    title: "Rune Pulse",
    tagline: "Strike glowing arcane runes before the timer expires.",
    tags: ["Reflex", "Touch / Mouse"],
    estimatedPlaytime: "30s",
    personalBestScore: 540,
    isPlayableAtAnyLevel: true,
  },
  {
    slug: "sky-dash",
    title: "Skyline Glide",
    tagline: "Soar between floating campus pillars in rhythmic bursts.",
    tags: ["Arcade", "Endless"],
    estimatedPlaytime: "60s",
    personalBestScore: 410,
    isPlayableAtAnyLevel: true,
  },
];
