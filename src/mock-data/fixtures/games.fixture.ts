import type { MiniGameCatalogItem } from "@/types/platform";

/**
 * Illustrative launch mini-game lineup — final games, difficulty, and playtime estimates remain [OPEN DECISION].
 */
export const ILLUSTRATIVE_GAMES: MiniGameCatalogItem[] = [
  {
    slug: "tower-stack",
    title: "Citadel Stack",
    tagline: "Time each falling block to build the highest spire.",
    objective:
      "Drop aligned slabs cleanly onto the tower to stack as many tiers as possible without missing the base.",
    difficulty: "Easy",
    thumbnailSrc: "/assets/game-tower-stack.svg",
    tags: ["Timing", "Single-Tap"],
    estimatedPlaytime: "45–90s",
    personalBestScore: null,
    desktopControls: "Press Spacebar, Enter, or Left Click anywhere on the game stage.",
    mobileControls: "Tap anywhere on the game stage to drop the moving slab.",
    instructions: [
      "Watch the hovering stone slab sweep across the top of your tower.",
      "Trigger your drop when it lines up cleanly—overhanging edges slice away.",
      "A complete miss ends the run and records your final height.",
    ],
    isPlayableAtAnyLevel: true,
  },
  {
    slug: "quick-tap",
    title: "Rune Pulse",
    tagline: "Strike glowing arcane runes before the timer expires.",
    objective:
      "Hit as many active target runes as possible within the 30-second countdown while avoiding decoys.",
    difficulty: "Medium",
    thumbnailSrc: "/assets/game-quick-tap.svg",
    tags: ["Reflex", "Touch / Mouse"],
    estimatedPlaytime: "30s",
    personalBestScore: null,
    desktopControls: "Left Click lit runes directly with your mouse or trackpad.",
    mobileControls: "Tap lit runes directly with your thumb or fingers.",
    instructions: [
      "Watch the rune grid as target symbols light up briefly.",
      "Hit active target runes consecutively to keep your pace sharp.",
      "Avoid decoy tiles and finish the 30-second round cleanly.",
    ],
    isPlayableAtAnyLevel: true,
  },
  {
    slug: "sky-dash",
    title: "Skyline Glide",
    tagline: "Soar between floating campus pillars in rhythmic bursts.",
    objective:
      "Pilot your glider smoothly through consecutive pillar gaps without striking edges or dropping out.",
    difficulty: "Challenging",
    thumbnailSrc: "/assets/game-sky-dash.svg",
    tags: ["Arcade", "Endless"],
    estimatedPlaytime: "60s",
    personalBestScore: null,
    desktopControls: "Press Spacebar, Up Arrow, or Left Click to pulse upward.",
    mobileControls: "Tap the screen rhythmically to maintain altitude.",
    instructions: [
      "Use short, timed pulses to keep your glider level between gates.",
      "Pass cleanly through each open campus arch to advance your run.",
      "Colliding with a pillar or falling below the stage ends the run.",
    ],
    isPlayableAtAnyLevel: true,
  },
];
