import type {
  ActivityNotification,
  DevPresetId,
  PlayerSessionSnapshot,
  RecentActivityItem,
} from "@/types/platform";

export interface DevPresetEntry {
  id: DevPresetId;
  label: string;
  description: string;
  simulateNetworkFailure: boolean;
  snapshot: PlayerSessionSnapshot;
  notifications: ActivityNotification[];
  recentActivity: RecentActivityItem[];
}

const DEFAULT_NOTIFICATIONS: ActivityNotification[] = [
  {
    id: "notif-1",
    title: "Level 3 Cap Active",
    detail: "Official Competition Points cap is set to an illustrative 1,500 limit.",
    timeLabel: "12m ago",
    tone: "official",
  },
  {
    id: "notif-2",
    title: "Store Tokens Updated",
    detail: "Redeemable Game Points can be used in the Game Store without QR locks.",
    timeLabel: "38m ago",
    tone: "redeemable",
  },
  {
    id: "notif-3",
    title: "Final Live Competition",
    detail: "Details and schedule will be shared closer to the event.",
    timeLabel: "1h ago",
    tone: "info",
  },
];

const ACTIVE_RECENT_ACTIVITY: RecentActivityItem[] = [
  {
    id: "act-1",
    category: "game",
    title: "Citadel Stack Run Completed",
    detail: "New personal best recorded; Official & Redeemable balances updated.",
    timeLabel: "12m ago",
  },
  {
    id: "act-2",
    category: "qr",
    title: "Level 3 Campus QR Unlocked",
    detail: "Illustrative Official Competition cap raised to 1,500.",
    timeLabel: "1h ago",
  },
  {
    id: "act-3",
    category: "team",
    title: "Team Contribution Logged",
    detail: "Official points contributed toward Team Ember Forge.",
    timeLabel: "2h ago",
  },
];

/**
 * Illustrative mock state presets for frontend development.
 * Numbers are intentionally non-proportional so no Official-to-Redeemable conversion rate is implied.
 * Character selection determines illustrative team assignment in active presets.
 */
export const DEV_PRESETS: Record<DevPresetId, DevPresetEntry> = {
  "logged-out": {
    id: "logged-out",
    label: "Logged Out / New User",
    description: "Unauthenticated state for verifying /auth entry & shell fallbacks.",
    simulateNetworkFailure: false,
    snapshot: {
      isAuthenticated: false,
      hasCompletedOnboarding: false,
      player: null,
      balances: {
        officialPoints: 0,
        redeemablePoints: 0,
      },
      availableCredits: 0,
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
  "level-0-explorer": {
    id: "level-0-explorer",
    label: "Level 0 Explorer",
    description: "Logged-in student before first QR scan (0 Official Points, Open Access active).",
    simulateNetworkFailure: false,
    snapshot: {
      isAuthenticated: true,
      hasCompletedOnboarding: true,
      player: {
        id: "stu-000",
        handle: "novice_iiitg",
        displayName: "Aarav (Mock)",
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
        redeemablePoints: 135,
      },
      availableCredits: 5,
      levelInfo: {
        currentLevel: 0,
        levelTitle: "Campus Drifter",
        officialScoreCap: 0,
        remainingCapRoom: 0,
        isCapReached: false,
        isOfficialScoringUnlocked: false,
      },
    },
    notifications: [
      {
        id: "notif-lvl0",
        title: "Scan Level 1 QR to Compete",
        detail: "All mini-games are playable now; Level 1 QR unlocks Official Competition Points.",
        timeLabel: "Just now",
        tone: "warning",
      },
    ],
    recentActivity: [
      {
        id: "act-lvl0-1",
        category: "game",
        title: "Rune Pulse Practice Run",
        detail: "Earned Redeemable Game Points (0 Official Points at Level 0).",
        timeLabel: "18m ago",
      },
      {
        id: "act-lvl0-2",
        category: "team",
        title: "Assigned to Team Astral Weave",
        detail: "Character Lyra, Rune Weaver linked to Team Astral Weave.",
        timeLabel: "1h ago",
      },
    ],
  },
  "level-3-active": {
    id: "level-3-active",
    label: "Level 3 Active",
    description: "Active competitor with partial Official Score Cap headroom remaining.",
    simulateNetworkFailure: false,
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
        individualRank: 18,
        factionContributionPoints: 1120,
      },
      balances: {
        officialPoints: 1120,
        redeemablePoints: 345,
      },
      availableCredits: 4,
      levelInfo: {
        currentLevel: 3,
        levelTitle: "Spire Challenger",
        officialScoreCap: 1500,
        remainingCapRoom: 380,
        isCapReached: false,
        isOfficialScoringUnlocked: true,
      },
    },
    notifications: DEFAULT_NOTIFICATIONS,
    recentActivity: ACTIVE_RECENT_ACTIVITY,
  },
  "zero-credits-decorative": {
    id: "zero-credits-decorative",
    label: "Level 3 Zero Credits",
    description:
      "Authenticated Level 3 player with 0 Game Credits (Decorative Mode only).",
    simulateNetworkFailure: false,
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
        individualRank: 18,
        factionContributionPoints: 1120,
      },
      balances: {
        officialPoints: 1120,
        redeemablePoints: 345,
      },
      availableCredits: 0,
      levelInfo: {
        currentLevel: 3,
        levelTitle: "Spire Challenger",
        officialScoreCap: 1500,
        remainingCapRoom: 380,
        isCapReached: false,
        isOfficialScoringUnlocked: true,
      },
    },
    notifications: [
      {
        id: "notif-zero-credits",
        title: "0 Game Credits Remaining",
        detail: "Mini-games remain playable in Decorative Mode (0 Official & 0 Redeemable points).",
        timeLabel: "Just now",
        tone: "warning",
      },
      ...DEFAULT_NOTIFICATIONS,
    ],
    recentActivity: ACTIVE_RECENT_ACTIVITY,
  },
  "level-3-capped": {
    id: "level-3-capped",
    label: "Level 3 Cap Reached",
    description: "100% of illustrative Level 3 Official Cap reached; Redeemable Points unaffected.",
    simulateNetworkFailure: false,
    snapshot: {
      isAuthenticated: true,
      hasCompletedOnboarding: true,
      player: {
        id: "stu-104",
        handle: "spark_runner",
        displayName: "Kabir Verma (Mock)",
        avatarSrc: "/assets/avatar-sentinel.svg",
        characterId: "vorn",
        characterName: "Vorn, Citadel Guard",
        factionId: "verdant-pact",
        factionName: "Team Verdant Pact",
        individualRank: 9,
        factionContributionPoints: 1500,
      },
      balances: {
        officialPoints: 1500,
        redeemablePoints: 490,
      },
      availableCredits: 3,
      levelInfo: {
        currentLevel: 3,
        levelTitle: "Spire Challenger",
        officialScoreCap: 1500,
        remainingCapRoom: 0,
        isCapReached: true,
        isOfficialScoringUnlocked: true,
      },
    },
    notifications: [
      {
        id: "notif-cap",
        title: "Official Cap Reached (1,500 / 1,500)",
        detail: "Scan Level 4 QR on campus to raise your Official Competition Points cap.",
        timeLabel: "4m ago",
        tone: "warning",
      },
      ...DEFAULT_NOTIFICATIONS.slice(1),
    ],
    recentActivity: [
      {
        id: "act-cap-1",
        category: "qr",
        title: "Level 3 Cap Reached",
        detail: "Reached 1,500 / 1,500 illustrative Official Points limit.",
        timeLabel: "4m ago",
      },
      {
        id: "act-cap-2",
        category: "store",
        title: "Store Voucher Claimed",
        detail: "Redeemed an illustrative merch coupon with Redeemable Game Points.",
        timeLabel: "45m ago",
      },
    ],
  },
  "level-6-uncapped": {
    id: "level-6-uncapped",
    label: "Level 6 Uncapped",
    description: "All campus QRs unlocked; Official Competition Points have no upper cap.",
    simulateNetworkFailure: false,
    snapshot: {
      isAuthenticated: true,
      hasCompletedOnboarding: true,
      player: {
        id: "stu-601",
        handle: "apex_warden",
        displayName: "Meera Nair (Mock)",
        avatarSrc: "/assets/avatar-ranger.svg",
        characterId: "lyra",
        characterName: "Lyra, Rune Weaver",
        factionId: "astral-weave",
        factionName: "Team Astral Weave",
        individualRank: 2,
        factionContributionPoints: 4280,
      },
      balances: {
        officialPoints: 4280,
        redeemablePoints: 915,
      },
      availableCredits: 8,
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
        id: "notif-lvl6",
        title: "Level 6 Uncapped Active",
        detail: "All runs count toward Official Competition Points without a cap.",
        timeLabel: "19m ago",
        tone: "official",
      },
    ],
    recentActivity: [
      {
        id: "act-lvl6-1",
        category: "qr",
        title: "Level 6 Campus QR Unlocked",
        detail: "Official Competition Points are now uncapped across all mini-games.",
        timeLabel: "19m ago",
      },
      {
        id: "act-lvl6-2",
        category: "game",
        title: "Skyline Glide High Score",
        detail: "Climbed to Individual Rank #2 in mock standings.",
        timeLabel: "32m ago",
      },
    ],
  },
  "empty-zero-state": {
    id: "empty-zero-state",
    label: "Empty / Zero-State",
    description: "Signed-in student with zero balances, pending team, and empty activity.",
    simulateNetworkFailure: false,
    snapshot: {
      isAuthenticated: true,
      hasCompletedOnboarding: false,
      player: {
        id: "stu-001",
        handle: "fresh_cadet",
        displayName: "New Student (Mock)",
        avatarSrc: "/assets/avatar-adventurer.svg",
        factionId: null,
        factionName: "Team Pending",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: {
        officialPoints: 0,
        redeemablePoints: 0,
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
  "spotty-connectivity": {
    id: "spotty-connectivity",
    label: "Spotty Connectivity",
    description: "Simulates campus network latency & failed requests for retry UI testing.",
    simulateNetworkFailure: true,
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
        individualRank: 18,
        factionContributionPoints: 1120,
      },
      balances: {
        officialPoints: 1120,
        redeemablePoints: 345,
      },
      availableCredits: 4,
      levelInfo: {
        currentLevel: 3,
        levelTitle: "Spire Challenger",
        officialScoreCap: 1500,
        remainingCapRoom: 380,
        isCapReached: false,
        isOfficialScoringUnlocked: true,
      },
    },
    notifications: DEFAULT_NOTIFICATIONS,
    recentActivity: ACTIVE_RECENT_ACTIVITY,
  },
};
