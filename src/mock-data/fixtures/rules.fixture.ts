export interface RulesPointSystemSpec {
  id: "official" | "redeemable";
  title: string;
  subtitle: string;
  rules: string[];
}

export interface RulesSectionSpec {
  id: string;
  number: string;
  title: string;
  summary: string;
  bullets: string[];
  openDecisionNote?: string;
}

export const RULES_INTRO = {
  eyebrow: "Field Manual",
  title: "Rules & How to Play",
  lead: "Everything you need to compete, unlock campus QR levels, and earn store rewards in the Yuvaan 2027 Game Platform.",
  quickLinks: [
    { id: "the-quest", label: "01. The Quest" },
    { id: "levels-qr", label: "02. Levels & QR" },
    { id: "point-systems", label: "03. Point Systems" },
    { id: "competition", label: "04. Competition" },
    { id: "game-store", label: "05. Game Store" },
  ],
} as const;

export const RULES_SECTIONS: Record<
  "quest" | "levels" | "competition" | "store",
  RulesSectionSpec
> = {
  quest: {
    id: "the-quest",
    number: "01",
    title: "The Quest",
    summary:
      "The Yuvaan 2027 Game Platform connects physical exploration across the IIIT Guwahati campus with fast browser mini-games.",
    bullets: [
      "Explore campus zones to discover physical level QR codes and raise your competitive ceiling.",
      "Jump into browser mini-games anytime from the Game Arena to test your skill, set personal bests, and earn rewards.",
    ],
  },
  levels: {
    id: "levels-qr",
    number: "02",
    title: "Levels & QR Quests",
    summary:
      "Your global player level spans all mini-games and determines Official Competition Point eligibility and caps—never game access.",
    bullets: [
      "Physical campus QR codes unlock player levels across the platform.",
      "Every level has its own unique physical QR code.",
      "Each student can unlock a given level only once, and unlocked levels remain permanent.",
      "Scan a level QR before playing if you want your upcoming runs to count toward Official Competition Points.",
      "Open Access Rule: all mini-games remain playable regardless of your unlocked level.",
      "Level 0 players can still play every mini-game and earn Redeemable Game Points.",
    ],
    openDecisionNote:
      "Final numeric level caps for Levels 1–5 and campus QR clue placement remain pending final confirmation.",
  },
  competition: {
    id: "competition",
    number: "04",
    title: "Individual & Faction Competition",
    summary:
      "Compete on two fronts using your Official Competition Points: individual standings and faction pride.",
    bullets: [
      "Individual Leaderboards rank participating students directly by Official Competition Points.",
      "Faction Competition tracks collective faction standings and each player's official contribution toward their faction.",
      "Final live competition qualification and event phase timing will be announced alongside fest schedules.",
    ],
    openDecisionNote:
      "Faction names, student assignment/selection rules, faction scoring aggregation formulas, tie-breakers, and live-final qualification rules remain open decisions.",
  },
  store: {
    id: "game-store",
    number: "05",
    title: "Game Store",
    summary:
      "Spend your Redeemable Game Points inside the platform's dedicated Game Store—no QR level unlock is required.",
    bullets: [
      "Redeemable Game Points serve as the exclusive store currency.",
      "Available reward categories include sponsor coupons, Yuvaan merch coupons, and rewards.",
    ],
    openDecisionNote:
      "Final reward catalogue, per-student redemption limits, stock rules, and physical booth coupon verification procedures remain open decisions.",
  },
};

export const RULES_POINT_SYSTEMS: {
  sectionId: string;
  number: string;
  title: string;
  summary: string;
  systems: RulesPointSystemSpec[];
  openDecisionNote: string;
} = {
  sectionId: "point-systems",
  number: "03",
  title: "Two Independent Point Systems",
  summary:
    "Yuvaan tracks Official Competition Points and Redeemable Game Points completely separately. They are never merged or combined.",
  systems: [
    {
      id: "official",
      title: "Official Competition Points",
      subtitle: "Rankings & Faction Standing",
      rules: [
        "Used for individual competition rankings and faction competition.",
        "Subject to the cumulative score cap of your currently unlocked QR level.",
        "Runs played before unlocking the relevant level earn zero Official Competition Points.",
        "Each higher level unlock increases your cumulative cap; Level 6 is uncapped.",
      ],
    },
    {
      id: "redeemable",
      title: "Redeemable Game Points",
      subtitle: "Game Store Currency",
      rules: [
        "Earned by playing mini-games, regardless of your unlocked level (including Level 0).",
        "Used exclusively in the Game Store—never counted toward leaderboards.",
        "Can be spent on sponsor rewards, merch coupons, and other approved rewards.",
      ],
    },
  ],
  openDecisionNote:
    "Exact per-game point earning rates, any conversion formulas, and how scores beyond the official cap affect Redeemable Game Points remain open decisions.",
};
