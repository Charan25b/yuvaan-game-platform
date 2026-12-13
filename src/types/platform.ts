/**
 * UI display types and view-models for the Yuvaan 2027 Game Platform frontend.
 * These represent frontend presentation shapes only—not backend schemas or API contracts.
 */

export type GlobalLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type CharacterId = "kaelen" | "lyra" | "vorn" | "nyx";

export type FactionId =
  | "ember-forge"
  | "astral-weave"
  | "verdant-pact"
  | "cobalt-crest";

export type DevPresetId =
  | "logged-out"
  | "level-0-explorer"
  | "level-3-active"
  | "zero-credits-decorative"
  | "level-3-capped"
  | "level-6-uncapped"
  | "empty-zero-state"
  | "spotty-connectivity";

export interface DevPresetEntry {
  id: DevPresetId;
  label: string;
  description: string;
  simulateNetworkFailure: boolean;
  initialGameStats?: Record<string, GameRunStatEntry>;
  initialInventory?: OwnerInventoryItem[];
  snapshot: PlayerSessionSnapshot;
  notifications: ActivityNotification[];
  recentActivity: RecentActivityItem[];
}

export interface DevLeaderboardPresetEntry {
  key: string;
  basePresetId: DevPresetId;
  label: string;
  description: string;
  simulateEmptyLeaderboard?: boolean;
  simulateEmptyEvents?: boolean;
  initialInventoryOverride?: OwnerInventoryItem[];
  initialGameStatsOverride?: Record<string, GameRunStatEntry>;
  snapshot: PlayerSessionSnapshot;
  notifications: ActivityNotification[];
  recentActivity: RecentActivityItem[];
}

export interface AvatarOption {
  id: string;
  label: string;
  src: string;
}

export interface FantasyCharacterOption {
  id: CharacterId;
  name: string;
  archetype: string;
  shortDescription: string;
  artworkSrc: string;
}

export interface FactionSummary {
  id: FactionId;
  name: string;
  motto: string;
  accentToken: string;
  crestSrc: string;
  totalOfficialPoints: number;
  rank: number;
}

export interface CurrencyBalances {
  /** Official Competition Points — governs individual & team rankings; capped by global level */
  officialPoints: number;
  /** Redeemable Game Points — store currency earned across runs; strictly separate from official points */
  redeemablePoints: number;
}

export interface LevelCapInfo {
  currentLevel: GlobalLevel;
  levelTitle: string;
  /** Null represents uncapped official competition scoring (Level 6) */
  officialScoreCap: number | null;
  remainingCapRoom: number | null;
  isCapReached: boolean;
  isOfficialScoringUnlocked: boolean;
}

export interface PlayerIdentity {
  id: string;
  handle: string;
  displayName: string;
  avatarSrc: string;
  characterId?: string;
  characterName?: string;
  /** Optional private contact fields; never shown on public profiles */
  email?: string;
  phone?: string;
  /** Null when team selection/assignment is pending [OPEN DECISION] */
  factionId: FactionId | null;
  factionName: string;
  individualRank: number | null;
  factionContributionPoints: number;
}

export interface PlayerSessionSnapshot {
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;
  player: PlayerIdentity | null;
  balances: CurrencyBalances;
  /** Playable game attempts — strictly separate from Official & Redeemable Points */
  availableCredits: number;
  levelInfo: LevelCapInfo;
}

export interface ActivityNotification {
  id: string;
  title: string;
  detail: string;
  timeLabel: string;
  tone: "official" | "redeemable" | "info" | "warning";
}

export interface RecentActivityItem {
  id: string;
  category: "game" | "qr" | "team" | "store";
  title: string;
  detail: string;
  timeLabel: string;
}

export interface LiveCompetitionBannerData {
  badgeLabel: string;
  title: string;
  summary: string;
}

export interface PlatformStatsSummary {
  registeredPlayers: number;
  gamesPlayed: number;
  combinedPlayerScore: number;
  disclaimer: string;
}

export type IllustrativeDifficulty = "Easy" | "Medium" | "Challenging";

export interface MiniGameCatalogItem {
  slug: string;
  title: string;
  tagline: string;
  objective: string;
  /** Illustrative mock metadata only — final game difficulty tuning remains [OPEN DECISION] */
  difficulty: IllustrativeDifficulty;
  thumbnailSrc: string;
  tags: string[];
  /** Illustrative estimate only */
  estimatedPlaytime: string;
  personalBestScore: number | null;
  desktopControls: string;
  mobileControls: string;
  instructions: string[];
  /** Open Access Rule: always true regardless of unlocked level */
  isPlayableAtAnyLevel: true;
}

export interface GameModuleProps {
  gameSlug: string;
  isPaused: boolean;
  isMuted: boolean;
  onScoreUpdate: (liveScore: number) => void;
  onGameOver: (rawRunScore: number) => void;
}

export type GameRunMode = "credited" | "decorative";

export type GameAdapterKind = "dynamic-module" | "iframe";

export interface GameProgressSnapshot {
  label?: string;
  valueText: string;
  ratio?: number;
}

export interface GameAdapterCapabilities {
  kind: GameAdapterKind;
  supportsPause: boolean;
  supportsMute: boolean;
  supportsProgress: boolean;
  preferredStageMode: "fullscreen" | "aspect-fit";
}

export interface GameStageProps {
  gameSlug: string;
  runId: number;
  runMode: GameRunMode;
  isPaused: boolean;
  isMuted: boolean;
  onReady: () => void;
  onScoreUpdate: (liveScore: number) => void;
  onProgressUpdate?: (progress: GameProgressSnapshot) => void;
  onGameOver: (rawRunScore: number) => void;
  onError: (message: string) => void;
}

export interface GameAdapterSpec {
  slug: string;
  adapterLabel: string;
  isTemporaryMockAdapter: boolean;
  capabilities: GameAdapterCapabilities;
  /** Optional stage initialization timeout override in milliseconds */
  initTimeoutMs?: number;
  /** Reserved for future iframe-isolated bundles (not wired in Phase 3.4A) */
  iframeSrc?: string;
}

export interface MockRunOutcomeSummary {
  runMode: GameRunMode;
  rawRunScore: number;
  officialStatusLabel: string;
  officialDetail: string;
  redeemableStatusLabel: string;
  redeemableDetail: string;
  decorativeStatusLabel: string;
  decorativeDetail: string;
  needsQrScan: boolean;
  nextQrLevel: number | null;
  creditsRemainingAfterRun: number;
}

/**
 * Lifecycle status for an individual gameplay attempt:
 * - `launched`: sole active, in-progress state created at run start awaiting settlement.
 * - `completed`: terminal successful gameplay completion with settled score awards.
 * - `abandoned`: terminal attempt ended prematurely (credited runs forfeit consumed credit).
 * - `error`: terminal platform or game execution failure for this attempt.
 */
export type GameAttemptStatus =
  | "launched"
  | "completed"
  | "abandoned"
  | "error";

/** Terminal lifecycle statuses; abandoned and error must never be treated as completed */
export type GameAttemptTerminalStatus = Exclude<GameAttemptStatus, "launched">;

/** Normalized Official Competition Points award outcome category for a scored run */
export type OfficialScoringOutcome =
  | "decorative"
  | "qr-locked"
  | "cap-already-reached"
  | "partially-clamped"
  | "awarded-normal";

/** Integer ratio (numerator / denominator, floor-rounded) for raw-to-currency conversion */
export interface ScoreConversionRate {
  /** Non-negative safe integer multiplier numerator */
  numerator: number;
  /** Strictly positive safe integer divisor denominator */
  denominator: number;
}

/** Provisional per-game conversion rates for Official and Redeemable scoring tracks */
export interface GameScoringConfig {
  slug: string;
  officialRate: ScoreConversionRate;
  redeemableRate: ScoreConversionRate;
}

export type GameScoringConfigMap = Record<string, GameScoringConfig>;

/** Inputs required by the pure scoring engine to evaluate a completed attempt */
export interface ScoringCalculationInput {
  gameSlug: string;
  rawScore: number;
  runMode: GameRunMode;
  unlockedLevel: GlobalLevel;
  currentOfficialPoints: number;
}

/** Structured, side-effect-free scoring breakdown returned by calculateAttemptScoring */
export interface ScoringCalculationResult {
  gameSlug: string;
  runMode: GameRunMode;
  rawScore: number;
  unlockedLevel: GlobalLevel;
  /** Lifetime official cap for unlockedLevel; null represents uncapped Level 6 */
  officialCap: number | null;
  /** Converted Official Competition Points before level gating or cap clamping */
  officialCalculatedPoints: number;
  /** Actual Official Competition Points awarded after Level 0 gating and lifetime cap clamping */
  officialPointsAwarded: number;
  /** Redeemable Game Points awarded (unaffected by QR level or Official cap; 0 in decorative mode) */
  redeemablePointsAwarded: number;
  /** Per-attempt Showcase Score (equals rawScore in decorative runs; 0 in credited runs) */
  showcaseScore: number;
  previousOfficialPoints: number;
  updatedOfficialPoints: number;
  remainingCapRoomBefore: number | null;
  remainingCapRoomAfter: number | null;
  isCapReached: boolean;
  /**
   * True whenever officialPointsAwarded < officialCalculatedPoints
   * (raw arithmetic ceiling truncation, including Level 0's 0-point ceiling).
   * Use classifyOfficialScoringOutcome(result) to distinguish Level 0 QR-lock,
   * cap-already-reached, partial clamping, and normal awards.
   */
  wasClampedByCap: boolean;
}

/** Shared immutable fields recorded when a gameplay attempt launches */
export interface GameAttemptRecordBase {
  attemptId: string;
  gameSlug: string;
  runMode: GameRunMode;
  creditConsumed: boolean;
  /** Per-game scoring configuration snapshot captured at launch for deterministic settlement */
  scoringConfigSnapshot: GameScoringConfig;
  startedAt: string;
}

/** In-progress gameplay attempt awaiting terminal settlement */
export interface LaunchedGameAttemptRecord extends GameAttemptRecordBase {
  status: "launched";
  rawScore: null;
  officialPointsAwarded: 0;
  redeemablePointsAwarded: 0;
  /** Stored per-attempt only; any cumulative showcase total must be derived */
  showcaseScore: 0;
  endedAt: null;
}

/** Terminal gameplay attempt completed normally with settled scoring breakdown */
export interface CompletedGameAttemptRecord extends GameAttemptRecordBase {
  status: "completed";
  rawScore: number;
  officialPointsAwarded: number;
  redeemablePointsAwarded: number;
  /** Stored per-attempt only; any cumulative showcase total must be derived */
  showcaseScore: number;
  endedAt: string;
  scoringResult: ScoringCalculationResult;
}

/** Terminal attempt ended prematurely; yields zero awards and forfeits consumed credits */
export interface AbandonedGameAttemptRecord extends GameAttemptRecordBase {
  status: "abandoned";
  rawScore: null;
  officialPointsAwarded: 0;
  redeemablePointsAwarded: 0;
  /** Stored per-attempt only; any cumulative showcase total must be derived */
  showcaseScore: 0;
  endedAt: string;
  abandonReason?: string;
}

/** Terminal attempt halted due to platform or game execution failure; yields zero awards */
export interface ErrorGameAttemptRecord extends GameAttemptRecordBase {
  status: "error";
  rawScore: null;
  officialPointsAwarded: 0;
  redeemablePointsAwarded: 0;
  /** Stored per-attempt only; any cumulative showcase total must be derived */
  showcaseScore: 0;
  endedAt: string;
  errorMessage?: string;
}

/** Discriminated union for gameplay attempt records across active and terminal lifecycle states */
export type GameAttemptRecord =
  | LaunchedGameAttemptRecord
  | CompletedGameAttemptRecord
  | AbandonedGameAttemptRecord
  | ErrorGameAttemptRecord;

export type QrScanOutcomeStatus =
  | "valid-unlock"
  | "cap-not-reached"
  | "already-unlocked"
  | "event-ticket"
  | "invalid"
  | "scanning-error";

export interface QrScanResult {
  status: QrScanOutcomeStatus;
  message: string;
  scannedLevel?: GlobalLevel;
  previousLevel?: GlobalLevel;
  unlockedLevel?: GlobalLevel;
  unlockedTitle?: string;
  previousCap?: number | null;
  newCap?: number | null;
  newRemainingCapRoom?: number | null;
}

/** Public-safe competition entry used on Leaderboards (never exposes private balances or account settings). */
export interface LeaderboardRosterMember {
  id: string;
  handle: string;
  displayName: string;
  avatarSrc: string;
  characterId: string;
  characterName?: string;
  factionId: FactionId | null;
  officialPoints: number;
  isCurrentUser?: boolean;
}

export interface RankedPlayerEntry extends LeaderboardRosterMember {
  rank: number;
  teamName: string;
  teamCrestSrc: string | null;
}

export interface TeamMemberContribution extends LeaderboardRosterMember {
  teamRank: number;
  contributionPercent: number;
}

export interface TeamLeaderboardEntry {
  id: FactionId;
  name: string;
  motto: string;
  accentToken: string;
  crestSrc: string;
  rank: number;
  /** Derived directly by summing member Official Competition Points */
  totalOfficialPoints: number;
  memberCount: number;
  isCurrentUserTeam: boolean;
  topContributors: TeamMemberContribution[];
  allMembers: TeamMemberContribution[];
}

export interface MyTeamContributionSummary {
  team: TeamLeaderboardEntry;
  currentUserContribution: TeamMemberContribution | null;
}

export interface TeamHubProfile {
  factionId: FactionId;
  /** Illustrative provisional character pairing only; permanent assignment rules remain [OPEN DECISION] */
  characterId: string;
  description: string;
  playstyleTag: string;
}

export interface GameRunStatEntry {
  personalBestScore: number | null;
  runsLogged: number;
  creditedRuns: number;
  decorativeRuns: number;
}

export interface PlayerGameStatEntry {
  slug: string;
  title: string;
  thumbnailSrc: string;
  personalBestScore: number | null;
  runsLogged: number;
  creditedRuns?: number;
  decorativeRuns?: number;
}

export interface ProfileAchievementItem {
  id: string;
  title: string;
  description: string;
  category: "arena" | "quest" | "team";
  unlocked: boolean;
}

export type StoreCategoryId =
  | "all"
  | "merchandise"
  | "sponsor"
  | "coupons"
  | "tickets";

export type StoreAvailabilityStatus =
  | "available"
  | "low-stock"
  | "out-of-stock";

export interface StoreRewardItem {
  id: string;
  title: string;
  category: Exclude<StoreCategoryId, "all">;
  categoryLabel:
    | "Yuvaan Merchandise"
    | "Sponsor Rewards"
    | "Coupons"
    | "Event Tickets";
  shortDescription: string;
  details: string[];
  imageSrc: string;
  /** Spent exclusively from Redeemable Game Points (never Official Points) */
  redeemableCost: number | null;
  /** Optional illustrative cash fallback price; UI-only placeholder with no real gateway */
  illustrativeCashPriceInr: number | null;
  availability: StoreAvailabilityStatus;
  availabilityNote: string;
  isFeatured: boolean;
  inventoryCategory: OwnerInventoryItem["category"];
}

export interface StorePurchaseResult {
  status:
    | "success"
    | "insufficient-balance"
    | "out-of-stock"
    | "unauthenticated"
    | "error";
  message: string;
  updatedRedeemablePoints?: number;
  newInventoryItem?: OwnerInventoryItem;
}

export type TicketEntryStatus = "issued" | "entry-pending" | "checked-in";

export interface OwnerInventoryItem {
  id: string;
  rewardId?: string;
  title: string;
  category:
    | "Yuvaan Merchandise"
    | "Sponsor Reward"
    | "Merch Coupon"
    | "Event Ticket"
    | "Event Perk";
  statusLabel: string;
  acquisitionMethod: "redeemable-points" | "real-money-placeholder" | "mock-seed";
  acquiredAtLabel: string;
  detailNote?: string;
  ticketEntryStatus?: TicketEntryStatus;
}

export type EventStatus = "upcoming" | "live" | "completed";

export type EventCategory =
  | "Showcase"
  | "Tournament"
  | "Concert / Pro-Show"
  | "Workshop";

export interface EventScheduleSlot {
  id: string;
  timeLabel: string;
  title: string;
  note: string;
}

export interface YuvaanEventItem {
  id: string;
  title: string;
  category: EventCategory;
  status: EventStatus;
  dateLabel: string;
  timeLabel: string;
  venue: string;
  shortDescription: string;
  overview: string;
  imageSrc: string;
  isFeatured: boolean;
  ticketRequirementLabel: string;
  /** Reward IDs in STORE_REWARD_CATALOGUE granting venue passes for this event */
  linkedRewardIds: string[];
  schedule: EventScheduleSlot[];
  highlights: string[];
  instructions: string[];
}

export interface StudentTicketViewModel {
  inventoryId: string;
  ticketRef: string;
  ticketTitle: string;
  ticketTypeLabel: string;
  acquiredAtLabel: string;
  entryStatus: TicketEntryStatus;
  entryStatusLabel: "Issued" | "Entry Pending" | "Checked In";
  detailNote?: string;
  event: YuvaanEventItem | null;
}

/** Public-only profile view-model. Intentionally omits private contact info, Redeemable Points, Credits, and Inventory. */
export interface PublicPlayerProfileData {
  id: string;
  handle: string;
  displayName: string;
  avatarSrc: string;
  isCurrentUser: boolean;
  character: FantasyCharacterOption | null;
  team: {
    id: FactionId;
    name: string;
    crestSrc: string;
    rank: number | null;
    totalOfficialPoints: number;
    memberCount: number;
    memberTeamRank: number | null;
    contributionPercent: number;
  } | null;
  officialPoints: number;
  overallRank: number | null;
  unlockedLevel: GlobalLevel;
  levelTitle: string;
  gameStats: PlayerGameStatEntry[];
  achievements: ProfileAchievementItem[];
}

export interface MyProfileData {
  publicProfile: PublicPlayerProfileData;
  redeemablePoints: number;
  availableCredits: number;
  levelInfo: LevelCapInfo;
  email: string | null;
  phone: string | null;
  inventoryItems: OwnerInventoryItem[];
}
