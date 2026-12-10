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
    controlsSummary: "Tap screen or press Space / Click to drop each moving tier.",
    instructions: [
      "Wait for the hovering stone slab to align cleanly above your tower.",
      "Tap or press Space to lock it in place—overhangs slice off.",
      "Build as high as possible before a complete miss ends the round.",
    ],
    isPlayableAtAnyLevel: true,
  },
  {
    slug: "quick-tap",
    title: "Rune Pulse",
    tagline: "Strike glowing arcane runes before the timer expires.",
    tags: ["Reflex", "Touch / Mouse"],
    estimatedPlaytime: "30s",
    personalBestScore: 540,
    controlsSummary: "Tap or click active runes quickly before they fade.",
    instructions: [
      "Watch the grid for lit target runes during the 30-second burst.",
      "Tap active runes for score streaks; avoid decoys to keep momentum.",
      "Score as many clean hits as possible before time runs out.",
    ],
    isPlayableAtAnyLevel: true,
  },
  {
    slug: "sky-dash",
    title: "Skyline Glide",
    tagline: "Soar between floating campus pillars in rhythmic bursts.",
    tags: ["Arcade", "Endless"],
    estimatedPlaytime: "60s",
    personalBestScore: 410,
    controlsSummary: "Tap, Click, or press Up / Space to pulse upward.",
    instructions: [
      "Keep your glider airborne with rhythmic short taps.",
      "Thread cleanly through open pillar gates to advance your distance.",
      "Avoid colliding with pillar edges or dropping below the stage.",
    ],
    isPlayableAtAnyLevel: true,
  },
];
