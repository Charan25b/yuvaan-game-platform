import type { GlobalLevel } from "@/types/platform";

export interface IllustrativeLevelTier {
  level: GlobalLevel;
  title: string;
  /** Illustrative mock Official Competition Points cap; null = uncapped (Level 6). Final caps are [OPEN DECISION]. */
  illustrativeCap: number | null;
  summary: string;
}

export const ILLUSTRATIVE_LEVEL_TIERS: IllustrativeLevelTier[] = [
  {
    level: 0,
    title: "Level 0",
    illustrativeCap: 0,
    summary: "All games open for Store Points. Scan Level 0 QR anytime to unlock Level 1.",
  },
  {
    level: 1,
    title: "Level 1",
    illustrativeCap: 500,
    summary: "Enables Official Points up to 500. Reach 500 pts before scanning Level 1 QR for Level 2.",
  },
  {
    level: 2,
    title: "Level 2",
    illustrativeCap: 1000,
    summary: "Official cap raised to 1,000 pts. Reach cap before scanning Level 2 QR for Level 3.",
  },
  {
    level: 3,
    title: "Level 3",
    illustrativeCap: 1500,
    summary: "Official cap raised to 1,500 pts. Reach cap before scanning Level 3 QR for Level 4.",
  },
  {
    level: 4,
    title: "Level 4",
    illustrativeCap: 2000,
    summary: "Official cap raised to 2,000 pts. Reach cap before scanning Level 4 QR for Level 5.",
  },
  {
    level: 5,
    title: "Level 5",
    illustrativeCap: 3000,
    summary: "Official cap raised to 3,000 pts. Reach cap before scanning Level 5 QR for Level 6.",
  },
  {
    level: 6,
    title: "Level 6",
    illustrativeCap: null,
    summary: "Official Competition Points are uncapped across all games.",
  },
];

export const LEVELS_QUEST_COPY = {
  eyebrow: "Global Progression",
  pageTitle: "Levels & QR Quest",
  pageSubtitle:
    "Scan campus QRs to unlock and raise your global Official Points cap. Games stay open at all levels.",
  openAccessReminder:
    "All mini-games and Store Points stay active from Level 0.",
  capGateRule:
    "Level 0 QR unlocks Level 1 anytime; Levels 1–5 QRs require hitting each current Official cap first.",
  illustrativeDisclaimer:
    "Note: Level count (Levels 1–6 via Level 0–5 campus QRs), numeric caps, and QR rules remain illustrative ([OPEN DECISION]).",
} as const;

export function getIllustrativeLevelTier(level: GlobalLevel): IllustrativeLevelTier {
  return (
    ILLUSTRATIVE_LEVEL_TIERS.find((tier) => tier.level === level) ??
    ILLUSTRATIVE_LEVEL_TIERS[0]
  );
}
