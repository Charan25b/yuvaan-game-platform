import type {
  ActivityNotification,
  DevPresetId,
  PlayerSessionSnapshot,
} from "@/types/platform";

export interface DevPresetEntry {
  id: DevPresetId;
  label: string;
  description: string;
  simulateNetworkFailure: boolean;
  snapshot: PlayerSessionSnapshot;
  notifications: ActivityNotification[];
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
    detail: "Qualifier status and live schedule integration are queued for Phase 3+.",
    timeLabel: "1h ago",
    tone: "info",
  },
];

/**
 * Illustrative mock state presets for frontend development.
 * Numbers are intentionally non-proportional so no Official-to-Redeemable conversion rate is implied.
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
        avatarSrc: "/assets/avatar-adventurer.svg",
        factionId: "astral-weave",
        factionName: "Astral Weave",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: {
        officialPoints: 0,
        redeemablePoints: 135,
      },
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
        factionId: "ember-forge",
        factionName: "Ember Forge",
        individualRank: 18,
        factionContributionPoints: 1120,
      },
      balances: {
        officialPoints: 1120,
        redeemablePoints: 345,
      },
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
        avatarSrc: "/assets/avatar-adventurer.svg",
        factionId: "verdant-pact",
        factionName: "Verdant Pact",
        individualRank: 9,
        factionContributionPoints: 1500,
      },
      balances: {
        officialPoints: 1500,
        redeemablePoints: 490,
      },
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
        avatarSrc: "/assets/avatar-adventurer.svg",
        factionId: "astral-weave",
        factionName: "Astral Weave",
        individualRank: 2,
        factionContributionPoints: 4280,
      },
      balances: {
        officialPoints: 4280,
        redeemablePoints: 915,
      },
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
  },
  "empty-zero-state": {
    id: "empty-zero-state",
    label: "Empty / Zero-State",
    description: "Signed-in student with zero balances, zero activity, and empty notifications.",
    simulateNetworkFailure: false,
    snapshot: {
      isAuthenticated: true,
      hasCompletedOnboarding: false,
      player: {
        id: "stu-001",
        handle: "fresh_cadet",
        displayName: "New Student (Mock)",
        avatarSrc: "/assets/avatar-adventurer.svg",
        factionId: "ember-forge",
        factionName: "Ember Forge",
        individualRank: null,
        factionContributionPoints: 0,
      },
      balances: {
        officialPoints: 0,
        redeemablePoints: 0,
      },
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
        factionId: "ember-forge",
        factionName: "Ember Forge",
        individualRank: 18,
        factionContributionPoints: 1120,
      },
      balances: {
        officialPoints: 1120,
        redeemablePoints: 345,
      },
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
  },
};
