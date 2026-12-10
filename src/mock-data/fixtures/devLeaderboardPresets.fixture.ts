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
  {
    key: "team-ember-leader",
    basePresetId: "level-6-uncapped",
    label: "Top Contributor (#1 Ember)",
    description:
      "Top #1 individual & #1 Team Ember Forge contributor (@blaze_sovereign, dev-only).",
    snapshot: {
      isAuthenticated: true,
      hasCompletedOnboarding: true,
      player: {
        id: "stu-901",
        handle: "blaze_sovereign",
        displayName: "Ananya Sen (Mock)",
        avatarSrc: "/assets/avatar-sentinel.svg",
        characterId: "kaelen",
        characterName: "Kaelen, Gate Runner",
        factionId: "ember-forge",
        factionName: "Team Ember Forge",
        individualRank: 1,
        factionContributionPoints: 6740,
      },
      balances: {
        officialPoints: 6740,
        redeemablePoints: 880,
      },
      availableCredits: 6,
      levelInfo: {
        currentLevel: 6,
        levelTitle: "Yuvaan Ascendant",
        officialScoreCap: null,
        remainingCapRoom: null,
        isCapReached: false,
        isOfficialScoringUnlocked: true,
      },
    },
    notifications: [
      {
        id: "notif-ember-leader",
        title: "Top Team Ember Forge Contributor",
        detail: "Leading Team Ember Forge with 6,740 Official Competition Points.",
        timeLabel: "6m ago",
        tone: "official",
      },
    ],
    recentActivity: [
      {
        id: "act-ember-leader-1",
        category: "team",
        title: "Rank #1 in Team Ember Forge",
        detail: "Contributed 6,740 Official Competition Points toward Team Ember Forge.",
        timeLabel: "6m ago",
      },
    ],
  },
  {
    key: "team-pending-onboarded",
    basePresetId: "level-0-explorer",
    label: "Team Pending (Onboarded)",
    description:
      "Onboarded student with Nyx selected while team assignment remains pending (dev-only).",
    snapshot: {
      isAuthenticated: true,
      hasCompletedOnboarding: true,
      player: {
        id: "stu-099",
        handle: "wandering_fox",
        displayName: "Aanya Verma (Mock)",
        avatarSrc: "/assets/avatar-adventurer.svg",
        characterId: "nyx",
        characterName: "Nyx, Rift Scout",
        factionId: null,
        factionName: "Team Pending",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: {
        officialPoints: 0,
        redeemablePoints: 160,
      },
      availableCredits: 3,
      levelInfo: {
        currentLevel: 0,
        levelTitle: "Campus Drifter",
        officialScoreCap: 0,
        remainingCapRoom: 0,
        isCapReached: false,
        isOfficialScoringUnlocked: false,
      },
    },
    notifications: [],
    recentActivity: [],
  },
  {
    key: "profile-empty-extras",
    basePresetId: "level-0-explorer",
    label: "Empty Stats & Achievements",
    description:
      "Signed-in player on Team Astral Weave with 0 game stats, 0 achievements, and empty inventory (dev-only).",
    snapshot: {
      isAuthenticated: true,
      hasCompletedOnboarding: true,
      player: {
        id: "stu-077",
        handle: "quiet_voyager",
        displayName: "Karan Mehta (Mock)",
        avatarSrc: "/assets/avatar-scholar.svg",
        characterId: "lyra",
        characterName: "Lyra, Rune Weaver",
        factionId: "astral-weave",
        factionName: "Team Astral Weave",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: {
        officialPoints: 0,
        redeemablePoints: 45,
      },
      availableCredits: 2,
      levelInfo: {
        currentLevel: 0,
        levelTitle: "Campus Drifter",
        officialScoreCap: 0,
        remainingCapRoom: 0,
        isCapReached: false,
        isOfficialScoringUnlocked: false,
      },
    },
    notifications: [],
    recentActivity: [],
  },
];
