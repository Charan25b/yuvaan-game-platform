import type { DevLeaderboardPresetEntry } from "@/types/platform";

/**
 * Development-only leaderboard test presets.
 * Imported exclusively by DevStateSwitcher (mounted only when NODE_ENV === "development")
 * so empty-leaderboard controls and dev test identities are excluded from production builds.
 */
export const DEV_LEADERBOARD_PRESETS: DevLeaderboardPresetEntry[] = [
  {
    key: "lower-ranked-player",
    basePresetId: "level-3-active",
    label: "Lower-Ranked Player (#24)",
    description:
      "Authenticated Level 1 player outside Top 10 and in lower half of Team Verdant Pact.",
    snapshot: {
      isAuthenticated: true,
      hasCompletedOnboarding: true,
      player: {
        id: "stu-204",
        handle: "trail_rookie",
        displayName: "Devansh Roy (Mock)",
        avatarSrc: "/assets/avatar-ranger.svg",
        characterId: "nyx",
        characterName: "Nyx, Rift Scout",
        factionId: "verdant-pact",
        factionName: "Team Verdant Pact",
        individualRank: 24,
        factionContributionPoints: 180,
      },
      balances: {
        officialPoints: 180,
        redeemablePoints: 95,
      },
      availableCredits: 2,
      levelInfo: {
        currentLevel: 1,
        levelTitle: "Gate Seeker",
        officialScoreCap: 500,
        remainingCapRoom: 320,
        isCapReached: false,
        isOfficialScoringUnlocked: true,
      },
    },
    notifications: [
      {
        id: "notif-lower-rank",
        title: "Level 1 Active (180 / 500)",
        detail: "320 Official Competition Points room remaining before Level 2 QR unlock.",
        timeLabel: "15m ago",
        tone: "official",
      },
    ],
    recentActivity: [
      {
        id: "act-lower-1",
        category: "game",
        title: "Citadel Stack Run Completed",
        detail: "Climbed onto Verdant Pact roster (180 Official pts).",
        timeLabel: "15m ago",
      },
      {
        id: "act-lower-2",
        category: "qr",
        title: "Level 1 Campus QR Unlocked",
        detail: "Official Competition Points unlocked up to 500 (illustrative).",
        timeLabel: "42m ago",
      },
    ],
  },
  {
    key: "empty-leaderboard",
    basePresetId: "level-3-active",
    label: "Empty Leaderboard",
    description:
      "Simulates empty Individual & Team standings before official rankings populate (dev-only).",
    simulateEmptyLeaderboard: true,
    snapshot: {
      isAuthenticated: true,
      hasCompletedOnboarding: true,
      player: {
        id: "stu-103",
        handle: "cipher_knight",
        displayName: "Riya Sharma (Mock)",
        avatarSrc: "/assets/avatar-adventurer.svg",
        characterId: "kaelen",
        characterName: "Kaelen, Gate Runner",
        factionId: "ember-forge",
        factionName: "Team Ember Forge",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: {
        officialPoints: 0,
        redeemablePoints: 120,
      },
      availableCredits: 4,
      levelInfo: {
        currentLevel: 1,
        levelTitle: "Gate Seeker",
        officialScoreCap: 500,
        remainingCapRoom: 500,
        isCapReached: false,
        isOfficialScoringUnlocked: true,
      },
    },
    notifications: [],
    recentActivity: [],
  },
];
