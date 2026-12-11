import type { MiniGameCatalogItem } from "@/types/platform";

/**
 * Illustrative launch mini-game lineup — final games, difficulty, and playtime estimates remain [OPEN DECISION].
 */
export const ILLUSTRATIVE_GAMES: MiniGameCatalogItem[] = [
  {
    slug: "tower-stack",
    title: "Citadel Stack",
    tagline: "Drop aligned blocks to stack as high as possible.",
    objective: "Align each moving slab cleanly on top of the previous block; a complete miss ends the run.",
    difficulty: "Easy",
    thumbnailSrc: "/assets/game-tower-stack.svg",
    tags: ["Timing", "Single-Tap"],
    estimatedPlaytime: "45–90s",
    personalBestScore: null,
    desktopControls: "Spacebar, Enter, or Click to drop.",
    mobileControls: "Tap screen to drop.",
    instructions: [
      "Wait for the moving slab to align over the stack, then drop.",
      "Overhanging edges slice off; missing completely ends the run.",
    ],
    isPlayableAtAnyLevel: true,
  },
  {
    slug: "quick-tap",
    title: "Rune Pulse",
    tagline: "Hit lit runes within 30 seconds while avoiding decoys.",
    objective: "Tap active target tiles quickly during the 30-second countdown without hitting decoys.",
    difficulty: "Medium",
    thumbnailSrc: "/assets/game-quick-tap.svg",
    tags: ["Reflex", "Touch / Mouse"],
    estimatedPlaytime: "30s",
    personalBestScore: null,
    desktopControls: "Click lit tiles directly.",
    mobileControls: "Tap lit tiles directly.",
    instructions: [
      "Click or tap glowing target tiles before they fade.",
      "Skip decoy tiles; highest clean count at 30s wins.",
    ],
    isPlayableAtAnyLevel: true,
  },
  {
    slug: "sky-dash",
    title: "Skyline Glide",
    tagline: "Guide your glider smoothly through open pillar gaps.",
    objective: "Pulse altitude between pillars for as long as possible without hitting an obstacle.",
    difficulty: "Challenging",
    thumbnailSrc: "/assets/game-sky-dash.svg",
    tags: ["Arcade", "Endless"],
    estimatedPlaytime: "60s",
    personalBestScore: null,
    desktopControls: "Spacebar, Up Arrow, or Click to lift.",
    mobileControls: "Tap screen rhythmically to lift.",
    instructions: [
      "Use short taps or presses to stay level between pillars.",
      "Hitting any pillar or edge ends the run.",
    ],
    isPlayableAtAnyLevel: true,
  },
];
