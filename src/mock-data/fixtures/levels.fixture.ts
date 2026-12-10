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
    title: "Campus Drifter",
    illustrativeCap: 0,
    summary: "Play all mini-games freely. Scan Level 1 QR on campus to unlock Official Competition Points.",
  },
  {
    level: 1,
    title: "Gate Seeker",
    illustrativeCap: 500,
    summary: "Unlocks Official Competition scoring up to an illustrative Level 1 cap.",
  },
  {
    level: 2,
    title: "Rune Runner",
    illustrativeCap: 1000,
    summary: "Expands your global Official Competition Points cap across all mini-games.",
  },
  {
    level: 3,
    title: "Spire Challenger",
    illustrativeCap: 1500,
    summary: "Mid-tier campus explorer standing with higher Official Points headroom.",
  },
  {
    level: 4,
    title: "Chronicle Vanguard",
    illustrativeCap: 2000,
    summary: "Advanced global standing for active fest contenders.",
  },
  {
    level: 5,
    title: "Citadel Warden",
    illustrativeCap: 3000,
    summary: "Penultimate cap tier before uncapped competition.",
  },
  {
    level: 6,
    title: "Yuvaan Ascendant",
    illustrativeCap: null,
    summary: "Maximum campus QR progression — Official Competition Points are uncapped.",
  },
];

export const LEVELS_QUEST_COPY = {
  eyebrow: "Global Progression",
  pageTitle: "Levels & Campus QR Quest",
  pageSubtitle:
    "Your global player level belongs to your profile and applies across every mini-game. Unlock physical campus QR codes to enable and raise Official Competition Points eligibility.",
  openAccessReminder:
    "Open Access: Every mini-game and Redeemable Game Points stay active at all levels, including Level 0.",
  capGateRule:
    "Level 0 can unlock Level 1 immediately. Levels 1–5 must reach their Official Competition Points cap before unlocking the next level. Level 6 is uncapped.",
  illustrativeDisclaimer:
    "Note: Total QR tiers (currently 6 QR levels above Level 0), numeric cap limits, and QR campus placement remain illustrative placeholders ([OPEN DECISION]).",
  qrCodePrefix: "YUVAAN-LVL-",
} as const;

export function getIllustrativeLevelTier(level: GlobalLevel): IllustrativeLevelTier {
  return (
    ILLUSTRATIVE_LEVEL_TIERS.find((tier) => tier.level === level) ??
    ILLUSTRATIVE_LEVEL_TIERS[0]
  );
}
