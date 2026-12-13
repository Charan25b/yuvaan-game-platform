import {
  assertValidPlayerCharacterTeam,
  deriveTeamIdFromCharacterId,
  validatePlayerCharacterTeamAssignment,
} from "@/mock-data/characterTeamMapping";
import { ILLUSTRATIVE_LEVEL_TIERS } from "@/mock-data/fixtures/levels.fixture";
import {
  assertValidConversionRate,
  deriveLevelCapInfo,
} from "@/mock-data/scoringEngine";
import {
  abandonLaunchedAttempt,
  type SessionLifecycleState,
} from "@/mock-data/sessionLifecycle";
import type {
  ActivityNotification,
  CurrencyBalances,
  FactionId,
  GameAttemptRecord,
  GameRunMode,
  GameRunStatEntry,
  GameScoringConfig,
  GlobalLevel,
  OwnerInventoryItem,
  PlayerIdentity,
  PlayerSessionSnapshot,
  RecentActivityItem,
  ScoringCalculationResult,
  TicketEntryStatus,
} from "@/types/platform";

export const SESSION_STORAGE_SCHEMA_VERSION = 1 as const;
export const ACTIVE_SESSION_NAMESPACE_KEY =
  "yuvaan:mock-session:v1:active-namespace";
export const SESSION_NAMESPACE_KEY_PREFIX = "yuvaan:mock-session:v1:ns:";
export const INTERRUPTED_ATTEMPT_ABANDON_REASON =
  "Attempt interrupted before completion (session restored without refund).";

const MAX_PERSISTED_ATTEMPTS = 100;
const MAX_PERSISTED_STATS_ENTRIES = 50;
const MAX_PERSISTED_ACTIVITY_ITEMS = 10;
const MAX_PERSISTED_INVENTORY_ITEMS = 100;
const MAX_PERSISTED_NOTIFICATIONS = 10;

const VALID_FACTIONS = new Set<FactionId>([
  "ember-forge",
  "astral-weave",
  "verdant-pact",
  "cobalt-crest",
]);
const VALID_RUN_MODES = new Set<GameRunMode>(["credited", "decorative"]);
const VALID_ACTIVITY_CATEGORIES = new Set<RecentActivityItem["category"]>([
  "game",
  "qr",
  "team",
  "store",
]);
const VALID_NOTIFICATION_TONES = new Set<ActivityNotification["tone"]>([
  "official",
  "redeemable",
  "info",
  "warning",
]);
const VALID_INVENTORY_CATEGORIES = new Set<OwnerInventoryItem["category"]>([
  "Yuvaan Merchandise",
  "Sponsor Reward",
  "Merch Coupon",
  "Event Ticket",
  "Event Perk",
]);
const VALID_ACQUISITION_METHODS = new Set<OwnerInventoryItem["acquisitionMethod"]>([
  "redeemable-points",
  "real-money-placeholder",
  "mock-seed",
]);
const VALID_TICKET_ENTRY_STATUSES = new Set<TicketEntryStatus>([
  "issued",
  "entry-pending",
  "checked-in",
]);
const FORBIDDEN_SECRET_KEYS = new Set([
  "password",
  "credential",
  "confirmcredential",
  "token",
  "accesstoken",
  "refreshtoken",
  "authtoken",
  "secret",
  "sessionsecret",
  "apikey",
]);
const FORBIDDEN_RECORD_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export type BrowserStorageLike = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;

export interface PersistedPlayerIdentity {
  id: string;
  handle: string;
  displayName: string;
  avatarSrc: string;
  characterId?: string;
  characterName?: string;
  factionId: FactionId | null;
  factionName: string;
}

export interface PersistedSessionPayloadV1 {
  presetId: string;
  activeDevPresetKey: string;
  hasCompletedOnboarding: boolean;
  player: PersistedPlayerIdentity;
  unlockedLevel: GlobalLevel;
  balances: CurrencyBalances;
  availableCredits: number;
  attempts: GameAttemptRecord[];
  gameStatsBySlug: Record<string, GameRunStatEntry>;
  recentActivity: RecentActivityItem[];
  inventoryItems: OwnerInventoryItem[];
  notifications: ActivityNotification[];
  isLeaderboardEmpty: boolean;
  isEventsEmpty: boolean;
}

export interface PersistedSessionEnvelopeV1 {
  schemaVersion: typeof SESSION_STORAGE_SCHEMA_VERSION;
  namespace: string;
  savedAt: string;
  payload: PersistedSessionPayloadV1;
}

export type ValidationFailureReason =
  | "malformed-json"
  | "invalid-structure"
  | "unsupported-version"
  | "namespace-mismatch"
  | "forbidden-secret-field"
  | "invalid-fields";

export type ValidateEnvelopeResult =
  | {
      ok: true;
      envelope: PersistedSessionEnvelopeV1;
    }
  | {
      ok: false;
      reason: ValidationFailureReason;
      message: string;
    };

export interface HydratedSessionMeta {
  namespace: string;
  savedAt: string;
  presetId: string;
  activeDevPresetKey: string;
  inventoryItems: OwnerInventoryItem[];
  notifications: ActivityNotification[];
  isLeaderboardEmpty: boolean;
  isEventsEmpty: boolean;
}

export type HydrateStorageOutcome =
  | {
      status: "restored";
      state: SessionLifecycleState;
      meta: HydratedSessionMeta;
      recoveredInterruptedCount: number;
    }
  | {
      status: "explicit-guest";
    }
  | {
      status: "empty";
    }
  | {
      status: "corrupted";
      reason: ValidationFailureReason;
      message: string;
    };

export type LoadNamespaceOutcome =
  | {
      found: true;
      state: SessionLifecycleState;
      meta: HydratedSessionMeta;
      recoveredInterruptedCount: number;
    }
  | {
      found: false;
      corrupted: boolean;
      reason?: ValidationFailureReason;
    };

type ActiveMarkerV1 =
  | { schemaVersion: typeof SESSION_STORAGE_SCHEMA_VERSION; mode: "guest" }
  | {
      schemaVersion: typeof SESSION_STORAGE_SCHEMA_VERSION;
      mode: "namespace";
      namespace: string;
    };

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidIsoTimestamp(value: unknown): value is string {
  return isNonEmptyString(value) && !Number.isNaN(Date.parse(value));
}

function isNonNegativeSafeInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function isValidGlobalLevel(value: unknown): value is GlobalLevel {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    ILLUSTRATIVE_LEVEL_TIERS.some((tier) => tier.level === value)
  );
}

function containsForbiddenSecretField(node: unknown, depth = 0): boolean {
  if (depth > 8 || node === null || typeof node !== "object") {
    return false;
  }
  if (Array.isArray(node)) {
    return node.some((item) => containsForbiddenSecretField(item, depth + 1));
  }
  for (const [key, child] of Object.entries(node)) {
    if (FORBIDDEN_SECRET_KEYS.has(key.trim().toLowerCase())) {
      return true;
    }
    if (containsForbiddenSecretField(child, depth + 1)) {
      return true;
    }
  }
  return false;
}

function sanitizeScoringConfig(
  raw: unknown,
  expectedSlug: string,
): GameScoringConfig | null {
  if (!isPlainRecord(raw) || raw.slug !== expectedSlug) {
    return null;
  }
  if (!isPlainRecord(raw.officialRate) || !isPlainRecord(raw.redeemableRate)) {
    return null;
  }
  try {
    const officialRate = assertValidConversionRate({
      numerator: raw.officialRate.numerator as number,
      denominator: raw.officialRate.denominator as number,
    });
    const redeemableRate = assertValidConversionRate({
      numerator: raw.redeemableRate.numerator as number,
      denominator: raw.redeemableRate.denominator as number,
    });
    return {
      slug: expectedSlug,
      officialRate,
      redeemableRate,
    };
  } catch {
    return null;
  }
}

function validateScoringResult(
  raw: unknown,
  expectedSlug: string,
  expectedRunMode: GameRunMode,
  expectedRawScore: number,
  expectedOfficialAwarded: number,
  expectedRedeemableAwarded: number,
  expectedShowcaseScore: number,
): ScoringCalculationResult | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  const officialCap =
    raw.officialCap === null
      ? null
      : isNonNegativeSafeInteger(raw.officialCap)
        ? raw.officialCap
        : undefined;
  const remainingCapRoomBefore =
    raw.remainingCapRoomBefore === null
      ? null
      : isNonNegativeSafeInteger(raw.remainingCapRoomBefore)
        ? raw.remainingCapRoomBefore
        : undefined;
  const remainingCapRoomAfter =
    raw.remainingCapRoomAfter === null
      ? null
      : isNonNegativeSafeInteger(raw.remainingCapRoomAfter)
        ? raw.remainingCapRoomAfter
        : undefined;

  if (
    raw.gameSlug !== expectedSlug ||
    raw.runMode !== expectedRunMode ||
    raw.rawScore !== expectedRawScore ||
    !isValidGlobalLevel(raw.unlockedLevel) ||
    officialCap === undefined ||
    !isNonNegativeSafeInteger(raw.officialCalculatedPoints) ||
    raw.officialPointsAwarded !== expectedOfficialAwarded ||
    raw.redeemablePointsAwarded !== expectedRedeemableAwarded ||
    raw.showcaseScore !== expectedShowcaseScore ||
    !isNonNegativeSafeInteger(raw.previousOfficialPoints) ||
    !isNonNegativeSafeInteger(raw.updatedOfficialPoints) ||
    remainingCapRoomBefore === undefined ||
    remainingCapRoomAfter === undefined ||
    typeof raw.isCapReached !== "boolean" ||
    typeof raw.wasClampedByCap !== "boolean"
  ) {
    return null;
  }

  return {
    gameSlug: expectedSlug,
    runMode: expectedRunMode,
    rawScore: expectedRawScore,
    unlockedLevel: raw.unlockedLevel,
    officialCap,
    officialCalculatedPoints: raw.officialCalculatedPoints,
    officialPointsAwarded: expectedOfficialAwarded,
    redeemablePointsAwarded: expectedRedeemableAwarded,
    showcaseScore: expectedShowcaseScore,
    previousOfficialPoints: raw.previousOfficialPoints,
    updatedOfficialPoints: raw.updatedOfficialPoints,
    remainingCapRoomBefore,
    remainingCapRoomAfter,
    isCapReached: raw.isCapReached,
    wasClampedByCap: raw.wasClampedByCap,
  };
}

function validateAttemptRecord(raw: unknown): GameAttemptRecord | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  if (
    !isNonEmptyString(raw.attemptId) ||
    !isNonEmptyString(raw.gameSlug) ||
    !VALID_RUN_MODES.has(raw.runMode as GameRunMode) ||
    typeof raw.creditConsumed !== "boolean" ||
    !isValidIsoTimestamp(raw.startedAt)
  ) {
    return null;
  }

  const runMode = raw.runMode as GameRunMode;
  if (raw.creditConsumed !== (runMode === "credited")) {
    return null;
  }

  const scoringConfigSnapshot = sanitizeScoringConfig(
    raw.scoringConfigSnapshot,
    raw.gameSlug,
  );
  if (!scoringConfigSnapshot) {
    return null;
  }

  const base = {
    attemptId: raw.attemptId,
    gameSlug: raw.gameSlug,
    runMode,
    creditConsumed: raw.creditConsumed,
    scoringConfigSnapshot,
    startedAt: raw.startedAt,
  };

  if (raw.status === "launched") {
    if (
      raw.rawScore !== null ||
      raw.officialPointsAwarded !== 0 ||
      raw.redeemablePointsAwarded !== 0 ||
      raw.showcaseScore !== 0 ||
      raw.endedAt !== null
    ) {
      return null;
    }
    return {
      ...base,
      status: "launched",
      rawScore: null,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: 0,
      endedAt: null,
    };
  }

  if (raw.status === "completed") {
    if (
      !isNonNegativeSafeInteger(raw.rawScore) ||
      !isNonNegativeSafeInteger(raw.officialPointsAwarded) ||
      !isNonNegativeSafeInteger(raw.redeemablePointsAwarded) ||
      !isNonNegativeSafeInteger(raw.showcaseScore) ||
      !isValidIsoTimestamp(raw.endedAt)
    ) {
      return null;
    }

    if (
      runMode === "decorative" &&
      (raw.officialPointsAwarded !== 0 ||
        raw.redeemablePointsAwarded !== 0 ||
        raw.showcaseScore !== raw.rawScore)
    ) {
      return null;
    }
    if (runMode === "credited" && raw.showcaseScore !== 0) {
      return null;
    }

    const scoringResult = validateScoringResult(
      raw.scoringResult,
      raw.gameSlug,
      runMode,
      raw.rawScore,
      raw.officialPointsAwarded,
      raw.redeemablePointsAwarded,
      raw.showcaseScore,
    );
    if (!scoringResult) {
      return null;
    }

    return {
      ...base,
      status: "completed",
      rawScore: raw.rawScore,
      officialPointsAwarded: raw.officialPointsAwarded,
      redeemablePointsAwarded: raw.redeemablePointsAwarded,
      showcaseScore: raw.showcaseScore,
      endedAt: raw.endedAt,
      scoringResult,
    };
  }

  if (raw.status === "abandoned") {
    if (
      raw.rawScore !== null ||
      raw.officialPointsAwarded !== 0 ||
      raw.redeemablePointsAwarded !== 0 ||
      raw.showcaseScore !== 0 ||
      !isValidIsoTimestamp(raw.endedAt) ||
      (raw.abandonReason !== undefined && typeof raw.abandonReason !== "string")
    ) {
      return null;
    }
    return {
      ...base,
      status: "abandoned",
      rawScore: null,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: 0,
      endedAt: raw.endedAt,
      ...(isNonEmptyString(raw.abandonReason)
        ? { abandonReason: raw.abandonReason.trim() }
        : {}),
    };
  }

  if (raw.status === "error") {
    if (
      raw.rawScore !== null ||
      raw.officialPointsAwarded !== 0 ||
      raw.redeemablePointsAwarded !== 0 ||
      raw.showcaseScore !== 0 ||
      !isValidIsoTimestamp(raw.endedAt) ||
      (raw.errorMessage !== undefined && typeof raw.errorMessage !== "string")
    ) {
      return null;
    }
    return {
      ...base,
      status: "error",
      rawScore: null,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: 0,
      endedAt: raw.endedAt,
      ...(isNonEmptyString(raw.errorMessage)
        ? { errorMessage: raw.errorMessage.trim() }
        : {}),
    };
  }

  return null;
}

function validateGameStatsRecord(
  raw: unknown,
): Record<string, GameRunStatEntry> | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  const entries = Object.entries(raw);
  if (entries.length > MAX_PERSISTED_STATS_ENTRIES) {
    return null;
  }
  const validated: Record<string, GameRunStatEntry> = {};
  for (const [slug, stat] of entries) {
    if (!isNonEmptyString(slug) || FORBIDDEN_RECORD_KEYS.has(slug)) {
      return null;
    }
    if (!isPlainRecord(stat)) {
      return null;
    }
    if (
      !(
        stat.personalBestScore === null ||
        isNonNegativeSafeInteger(stat.personalBestScore)
      ) ||
      !isNonNegativeSafeInteger(stat.runsLogged) ||
      !isNonNegativeSafeInteger(stat.creditedRuns) ||
      !isNonNegativeSafeInteger(stat.decorativeRuns)
    ) {
      return null;
    }
    validated[slug] = {
      personalBestScore: stat.personalBestScore,
      runsLogged: stat.runsLogged,
      creditedRuns: stat.creditedRuns,
      decorativeRuns: stat.decorativeRuns,
    };
  }
  return validated;
}

function validateRecentActivityArray(raw: unknown): RecentActivityItem[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_PERSISTED_ACTIVITY_ITEMS) {
    return null;
  }
  const items: RecentActivityItem[] = [];
  for (const entry of raw) {
    if (!isPlainRecord(entry)) {
      return null;
    }
    if (
      !isNonEmptyString(entry.id) ||
      !VALID_ACTIVITY_CATEGORIES.has(
        entry.category as RecentActivityItem["category"],
      ) ||
      !isNonEmptyString(entry.title) ||
      typeof entry.detail !== "string" ||
      !isNonEmptyString(entry.timeLabel)
    ) {
      return null;
    }
    items.push({
      id: entry.id,
      category: entry.category as RecentActivityItem["category"],
      title: entry.title,
      detail: entry.detail,
      timeLabel: entry.timeLabel,
    });
  }
  return items;
}

function validateInventoryArray(raw: unknown): OwnerInventoryItem[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_PERSISTED_INVENTORY_ITEMS) {
    return null;
  }
  const items: OwnerInventoryItem[] = [];
  for (const entry of raw) {
    if (!isPlainRecord(entry)) {
      return null;
    }
    if (
      !isNonEmptyString(entry.id) ||
      (entry.rewardId !== undefined && typeof entry.rewardId !== "string") ||
      !isNonEmptyString(entry.title) ||
      !VALID_INVENTORY_CATEGORIES.has(
        entry.category as OwnerInventoryItem["category"],
      ) ||
      !isNonEmptyString(entry.statusLabel) ||
      !VALID_ACQUISITION_METHODS.has(
        entry.acquisitionMethod as OwnerInventoryItem["acquisitionMethod"],
      ) ||
      !isNonEmptyString(entry.acquiredAtLabel) ||
      (entry.detailNote !== undefined && typeof entry.detailNote !== "string") ||
      (entry.ticketEntryStatus !== undefined &&
        !VALID_TICKET_ENTRY_STATUSES.has(
          entry.ticketEntryStatus as TicketEntryStatus,
        ))
    ) {
      return null;
    }

    items.push({
      id: entry.id,
      ...(entry.rewardId !== undefined ? { rewardId: entry.rewardId } : {}),
      title: entry.title,
      category: entry.category as OwnerInventoryItem["category"],
      statusLabel: entry.statusLabel,
      acquisitionMethod:
        entry.acquisitionMethod as OwnerInventoryItem["acquisitionMethod"],
      acquiredAtLabel: entry.acquiredAtLabel,
      ...(entry.detailNote !== undefined ? { detailNote: entry.detailNote } : {}),
      ...(entry.ticketEntryStatus !== undefined
        ? { ticketEntryStatus: entry.ticketEntryStatus as TicketEntryStatus }
        : {}),
    });
  }
  return items;
}

function validateNotificationsArray(
  raw: unknown,
): ActivityNotification[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_PERSISTED_NOTIFICATIONS) {
    return null;
  }
  const items: ActivityNotification[] = [];
  for (const entry of raw) {
    if (!isPlainRecord(entry)) {
      return null;
    }
    if (
      !isNonEmptyString(entry.id) ||
      !isNonEmptyString(entry.title) ||
      typeof entry.detail !== "string" ||
      !isNonEmptyString(entry.timeLabel) ||
      !VALID_NOTIFICATION_TONES.has(entry.tone as ActivityNotification["tone"])
    ) {
      return null;
    }
    items.push({
      id: entry.id,
      title: entry.title,
      detail: entry.detail,
      timeLabel: entry.timeLabel,
      tone: entry.tone as ActivityNotification["tone"],
    });
  }
  return items;
}

function validatePlayerPayload(raw: unknown): PersistedPlayerIdentity | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  if (
    !isNonEmptyString(raw.id) ||
    !isNonEmptyString(raw.handle) ||
    !isNonEmptyString(raw.displayName) ||
    !isNonEmptyString(raw.avatarSrc) ||
    !isNonEmptyString(raw.factionName) ||
    !(raw.factionId === null || VALID_FACTIONS.has(raw.factionId as FactionId)) ||
    (raw.characterId !== undefined && typeof raw.characterId !== "string") ||
    (raw.characterName !== undefined && typeof raw.characterName !== "string")
  ) {
    return null;
  }

  const validatedFactionId = raw.factionId as FactionId | null;
  const assignmentValidation = validatePlayerCharacterTeamAssignment(
    {
      characterId: raw.characterId,
      characterName: raw.characterName,
      factionId: validatedFactionId,
      factionName: raw.factionName,
    },
    { requireAssignment: true },
  );
  if (!assignmentValidation.ok) {
    return null;
  }

  return {
    id: raw.id,
    handle: raw.handle,
    displayName: raw.displayName,
    avatarSrc: raw.avatarSrc,
    characterId: assignmentValidation.assignment.characterId,
    characterName:
      raw.characterName ?? assignmentValidation.assignment.characterName,
    factionId: assignmentValidation.assignment.teamId,
    factionName: raw.factionName,
  };
}

/**
 * Safely resolves window.sessionStorage on client renders; returns null on SSR or
 * when browser security policies restrict storage access.
 */
export function getBrowserSessionStorage(): BrowserStorageLike | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function buildPersistedSessionKey(namespace: string): string {
  return `${SESSION_NAMESPACE_KEY_PREFIX}${encodeURIComponent(namespace)}`;
}

/**
 * Computes the authoritative storage namespace for the signed-in session or active dev preset.
 * Returns null when unauthenticated so guest state never reads or touches player namespaces.
 */
export function deriveSessionNamespace(
  snapshot: PlayerSessionSnapshot,
  activeDevPresetKey: string,
): string | null {
  if (!snapshot.isAuthenticated || !snapshot.player) {
    return null;
  }
  const cleanId = snapshot.player.id.trim();
  const cleanHandle = snapshot.player.handle.trim().toLowerCase();
  if (!cleanId || !cleanHandle) {
    return null;
  }
  const cleanKey = activeDevPresetKey.trim() || "authenticated";
  if (cleanKey === "authenticated") {
    return `auth:${cleanId}:${cleanHandle}`;
  }
  return `preset:${cleanKey}:${cleanId}:${cleanHandle}`;
}

export interface BuildEnvelopeInput {
  presetId: string;
  activeDevPresetKey: string;
  state: SessionLifecycleState;
  inventoryItems: OwnerInventoryItem[];
  notifications: ActivityNotification[];
  isLeaderboardEmpty: boolean;
  isEventsEmpty: boolean;
  savedAt: string;
}

/**
 * Builds and serializes a versioned mock persistence envelope.
 * Strips PII (`email`, `phone`), credentials/secrets, UI chrome, and derived caps.
 */
export function buildPersistedSessionEnvelope(
  input: BuildEnvelopeInput,
): PersistedSessionEnvelopeV1 | null {
  const { snapshot } = input.state;
  const namespace = deriveSessionNamespace(snapshot, input.activeDevPresetKey);
  if (!namespace || !snapshot.player) {
    return null;
  }

  const sanitizedPlayer: PersistedPlayerIdentity = {
    id: snapshot.player.id,
    handle: snapshot.player.handle,
    displayName: snapshot.player.displayName,
    avatarSrc: snapshot.player.avatarSrc,
    ...(snapshot.player.characterId !== undefined
      ? { characterId: snapshot.player.characterId }
      : {}),
    ...(snapshot.player.characterName !== undefined
      ? { characterName: snapshot.player.characterName }
      : {}),
    factionId: snapshot.player.factionId,
    factionName: snapshot.player.factionName,
  };

  return {
    schemaVersion: SESSION_STORAGE_SCHEMA_VERSION,
    namespace,
    savedAt: input.savedAt,
    payload: {
      presetId: input.presetId,
      activeDevPresetKey: input.activeDevPresetKey,
      hasCompletedOnboarding: snapshot.hasCompletedOnboarding,
      player: sanitizedPlayer,
      unlockedLevel: snapshot.levelInfo.currentLevel,
      balances: {
        officialPoints: snapshot.balances.officialPoints,
        redeemablePoints: snapshot.balances.redeemablePoints,
      },
      availableCredits: snapshot.availableCredits,
      attempts: input.state.attempts.slice(-MAX_PERSISTED_ATTEMPTS),
      gameStatsBySlug: { ...input.state.gameStatsBySlug },
      recentActivity: input.state.recentActivity.slice(
        0,
        MAX_PERSISTED_ACTIVITY_ITEMS,
      ),
      inventoryItems: input.inventoryItems.slice(0, MAX_PERSISTED_INVENTORY_ITEMS),
      notifications: input.notifications.slice(0, MAX_PERSISTED_NOTIFICATIONS),
      isLeaderboardEmpty: Boolean(input.isLeaderboardEmpty),
      isEventsEmpty: Boolean(input.isEventsEmpty),
    },
  };
}

/**
 * Strictly validates raw JSON from untrusted browser storage without blind casting.
 */
export function parseAndValidatePersistedEnvelope(
  rawJson: string,
  expectedNamespace?: string,
): ValidateEnvelopeResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      reason: "malformed-json",
      message: "Stored mock session is not valid JSON.",
    };
  }

  if (!isPlainRecord(parsed)) {
    return {
      ok: false,
      reason: "invalid-structure",
      message: "Stored mock session root must be an object.",
    };
  }

  if (containsForbiddenSecretField(parsed)) {
    return {
      ok: false,
      reason: "forbidden-secret-field",
      message: "Stored mock session contained unexpected credential fields.",
    };
  }

  if (parsed.schemaVersion !== SESSION_STORAGE_SCHEMA_VERSION) {
    return {
      ok: false,
      reason: "unsupported-version",
      message: `Unsupported mock session schema version: ${String(parsed.schemaVersion)}.`,
    };
  }

  if (!isNonEmptyString(parsed.namespace) || !isValidIsoTimestamp(parsed.savedAt)) {
    return {
      ok: false,
      reason: "invalid-fields",
      message: "Stored mock session metadata is missing or invalid.",
    };
  }

  if (expectedNamespace !== undefined && parsed.namespace !== expectedNamespace) {
    return {
      ok: false,
      reason: "namespace-mismatch",
      message: "Stored mock session namespace does not match target player.",
    };
  }

  const rawPayload = parsed.payload;
  if (!isPlainRecord(rawPayload)) {
    return {
      ok: false,
      reason: "invalid-structure",
      message: "Stored mock session payload must be an object.",
    };
  }

  const player = validatePlayerPayload(rawPayload.player);
  const rawBalances = rawPayload.balances;
  const gameStatsBySlug = validateGameStatsRecord(rawPayload.gameStatsBySlug);
  const recentActivity = validateRecentActivityArray(rawPayload.recentActivity);
  const inventoryItems = validateInventoryArray(rawPayload.inventoryItems);
  const notifications = validateNotificationsArray(rawPayload.notifications);

  if (
    !isNonEmptyString(rawPayload.presetId) ||
    !isNonEmptyString(rawPayload.activeDevPresetKey) ||
    typeof rawPayload.hasCompletedOnboarding !== "boolean" ||
    !player ||
    !isValidGlobalLevel(rawPayload.unlockedLevel) ||
    !isPlainRecord(rawBalances) ||
    !isNonNegativeSafeInteger(rawBalances.officialPoints) ||
    !isNonNegativeSafeInteger(rawBalances.redeemablePoints) ||
    !isNonNegativeSafeInteger(rawPayload.availableCredits) ||
    !Array.isArray(rawPayload.attempts) ||
    rawPayload.attempts.length > MAX_PERSISTED_ATTEMPTS ||
    !gameStatsBySlug ||
    !recentActivity ||
    !inventoryItems ||
    !notifications ||
    typeof rawPayload.isLeaderboardEmpty !== "boolean" ||
    typeof rawPayload.isEventsEmpty !== "boolean"
  ) {
    return {
      ok: false,
      reason: "invalid-fields",
      message: "Stored mock session payload contains invalid or missing fields.",
    };
  }

  // Enforce consistency between persisted namespace and reconstructed identity
  const reconstructedSnapshot: PlayerSessionSnapshot = {
    isAuthenticated: true,
    hasCompletedOnboarding: rawPayload.hasCompletedOnboarding,
    player: {
      ...player,
      individualRank: null,
      factionContributionPoints: rawBalances.officialPoints,
    },
    balances: {
      officialPoints: rawBalances.officialPoints,
      redeemablePoints: rawBalances.redeemablePoints,
    },
    availableCredits: rawPayload.availableCredits,
    levelInfo: deriveLevelCapInfo(
      rawPayload.unlockedLevel,
      rawBalances.officialPoints,
    ),
  };

  const derivedNs = deriveSessionNamespace(
    reconstructedSnapshot,
    rawPayload.activeDevPresetKey,
  );
  if (derivedNs !== parsed.namespace) {
    return {
      ok: false,
      reason: "namespace-mismatch",
      message: "Stored mock session player identity does not match namespace.",
    };
  }

  const attempts: GameAttemptRecord[] = [];
  const seenAttemptIds = new Set<string>();
  for (const rawAttempt of rawPayload.attempts) {
    const validatedAttempt = validateAttemptRecord(rawAttempt);
    if (!validatedAttempt || seenAttemptIds.has(validatedAttempt.attemptId)) {
      return {
        ok: false,
        reason: "invalid-fields",
        message: "Stored mock session contains invalid or duplicate attempt records.",
      };
    }
    seenAttemptIds.add(validatedAttempt.attemptId);
    attempts.push(validatedAttempt);
  }

  return {
    ok: true,
    envelope: {
      schemaVersion: SESSION_STORAGE_SCHEMA_VERSION,
      namespace: parsed.namespace,
      savedAt: parsed.savedAt,
      payload: {
        presetId: rawPayload.presetId,
        activeDevPresetKey: rawPayload.activeDevPresetKey,
        hasCompletedOnboarding: rawPayload.hasCompletedOnboarding,
        player,
        unlockedLevel: rawPayload.unlockedLevel,
        balances: {
          officialPoints: rawBalances.officialPoints,
          redeemablePoints: rawBalances.redeemablePoints,
        },
        availableCredits: rawPayload.availableCredits,
        attempts,
        gameStatsBySlug,
        recentActivity,
        inventoryItems,
        notifications,
        isLeaderboardEmpty: rawPayload.isLeaderboardEmpty,
        isEventsEmpty: rawPayload.isEventsEmpty,
      },
    },
  };
}

/**
 * Transitions any active `launched` attempts left behind in storage into
 * `abandoned` through the pure lifecycle transition, preserving consumed
 * credits without refunds and leaving terminal attempts untouched.
 */
export function recoverInterruptedAttempts(
  state: SessionLifecycleState,
  recoveryEndedAt: string,
): {
  state: SessionLifecycleState;
  interruptedCount: number;
} {
  let nextState = state;
  let interruptedCount = 0;

  for (const entry of state.attempts) {
    if (entry.status !== "launched") {
      continue;
    }
    const transition = abandonLaunchedAttempt(nextState, {
      attemptId: entry.attemptId,
      endedAt: recoveryEndedAt,
      abandonReason: INTERRUPTED_ATTEMPT_ABANDON_REASON,
    });
    if (transition.ok) {
      nextState = transition.state;
      interruptedCount += 1;
    }
  }

  return {
    state: nextState,
    interruptedCount,
  };
}

function envelopeToRecoveredSession(
  envelope: PersistedSessionEnvelopeV1,
  recoveryEndedAt: string,
): {
  state: SessionLifecycleState;
  meta: HydratedSessionMeta;
  recoveredInterruptedCount: number;
} {
  const { payload } = envelope;
  const validatedAssignment = assertValidPlayerCharacterTeam(payload.player, {
    requireAssignment: true,
  });
  const derivedTeamId =
    deriveTeamIdFromCharacterId(validatedAssignment.characterId) ??
    validatedAssignment.teamId;
  const fullPlayer: PlayerIdentity = {
    ...payload.player,
    characterId: validatedAssignment.characterId,
    factionId: derivedTeamId,
    individualRank: null,
    factionContributionPoints: payload.balances.officialPoints,
  };

  const baseSnapshot: PlayerSessionSnapshot = {
    isAuthenticated: true,
    hasCompletedOnboarding: payload.hasCompletedOnboarding,
    player: fullPlayer,
    balances: {
      officialPoints: payload.balances.officialPoints,
      redeemablePoints: payload.balances.redeemablePoints,
    },
    availableCredits: payload.availableCredits,
    levelInfo: deriveLevelCapInfo(
      payload.unlockedLevel,
      payload.balances.officialPoints,
    ),
  };

  const baseState: SessionLifecycleState = {
    snapshot: baseSnapshot,
    attempts: payload.attempts,
    gameStatsBySlug: payload.gameStatsBySlug,
    recentActivity: payload.recentActivity,
  };

  const recovered = recoverInterruptedAttempts(baseState, recoveryEndedAt);

  return {
    state: recovered.state,
    meta: {
      namespace: envelope.namespace,
      savedAt: envelope.savedAt,
      presetId: payload.presetId,
      activeDevPresetKey: payload.activeDevPresetKey,
      inventoryItems: payload.inventoryItems,
      notifications: payload.notifications,
      isLeaderboardEmpty: payload.isLeaderboardEmpty,
      isEventsEmpty: payload.isEventsEmpty,
    },
    recoveredInterruptedCount: recovered.interruptedCount,
  };
}

function safeStorageGet(
  storage: BrowserStorageLike | null,
  key: string,
): { ok: true; value: string | null } | { ok: false } {
  if (!storage) {
    return { ok: false };
  }
  try {
    return { ok: true, value: storage.getItem(key) };
  } catch {
    return { ok: false };
  }
}

function safeStorageSet(
  storage: BrowserStorageLike | null,
  key: string,
  value: string,
): boolean {
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeStorageRemove(
  storage: BrowserStorageLike | null,
  key: string,
): boolean {
  if (!storage) {
    return false;
  }
  try {
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function parseActiveMarker(raw: string): ActiveMarkerV1 | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainRecord(parsed)) {
      return null;
    }
    if (parsed.schemaVersion !== SESSION_STORAGE_SCHEMA_VERSION) {
      return null;
    }
    if (parsed.mode === "guest") {
      return { schemaVersion: SESSION_STORAGE_SCHEMA_VERSION, mode: "guest" };
    }
    if (parsed.mode === "namespace" && isNonEmptyString(parsed.namespace)) {
      return {
        schemaVersion: SESSION_STORAGE_SCHEMA_VERSION,
        mode: "namespace",
        namespace: parsed.namespace,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Persists the current session into its isolated namespace and points the active
 * tab marker at that namespace. Safe when storage is unavailable or throws.
 */
export function persistSessionState(
  input: BuildEnvelopeInput,
  storage: BrowserStorageLike | null = getBrowserSessionStorage(),
): { ok: boolean; serialized: string | null } {
  const envelope = buildPersistedSessionEnvelope(input);
  if (!envelope) {
    const marker: ActiveMarkerV1 = {
      schemaVersion: SESSION_STORAGE_SCHEMA_VERSION,
      mode: "guest",
    };
    const ok = safeStorageSet(
      storage,
      ACTIVE_SESSION_NAMESPACE_KEY,
      JSON.stringify(marker),
    );
    return { ok, serialized: null };
  }

  let serialized: string;
  try {
    serialized = JSON.stringify(envelope);
  } catch {
    return { ok: false, serialized: null };
  }

  const key = buildPersistedSessionKey(envelope.namespace);
  const wroteRecord = safeStorageSet(storage, key, serialized);
  if (!wroteRecord) {
    return { ok: false, serialized: null };
  }

  const marker: ActiveMarkerV1 = {
    schemaVersion: SESSION_STORAGE_SCHEMA_VERSION,
    mode: "namespace",
    namespace: envelope.namespace,
  };
  const wroteMarker = safeStorageSet(
    storage,
    ACTIVE_SESSION_NAMESPACE_KEY,
    JSON.stringify(marker),
  );
  return { ok: wroteMarker, serialized };
}

/**
 * Sets the active tab marker to explicit guest mode without deleting other players'
 * isolated namespaces, allowing same-tab re-login restoration while blocking guest access.
 */
export function persistGuestLogoutMarker(
  storage: BrowserStorageLike | null = getBrowserSessionStorage(),
): boolean {
  const marker: ActiveMarkerV1 = {
    schemaVersion: SESSION_STORAGE_SCHEMA_VERSION,
    mode: "guest",
  };
  return safeStorageSet(
    storage,
    ACTIVE_SESSION_NAMESPACE_KEY,
    JSON.stringify(marker),
  );
}

/**
 * Removes an isolated namespace entry safely (for instance temporary pre-onboarding records).
 */
export function removeSessionNamespace(
  namespace: string,
  storage: BrowserStorageLike | null = getBrowserSessionStorage(),
): boolean {
  if (!isNonEmptyString(namespace)) {
    return false;
  }
  return safeStorageRemove(storage, buildPersistedSessionKey(namespace));
}

/**
 * Loads and validates a specific player namespace from storage (for example when
 * signing back in within the same tab), recovering interrupted launched attempts.
 */
export function loadAndRecoverNamespace(
  namespace: string,
  recoveryEndedAt: string,
  storage: BrowserStorageLike | null = getBrowserSessionStorage(),
): LoadNamespaceOutcome {
  if (!isNonEmptyString(namespace)) {
    return { found: false, corrupted: false };
  }

  const key = buildPersistedSessionKey(namespace);
  const readRes = safeStorageGet(storage, key);
  if (!readRes.ok || readRes.value === null) {
    return { found: false, corrupted: false };
  }

  const validated = parseAndValidatePersistedEnvelope(readRes.value, namespace);
  if (!validated.ok) {
    safeStorageRemove(storage, key);
    return {
      found: false,
      corrupted: true,
      reason: validated.reason,
    };
  }

  const recovered = envelopeToRecoveredSession(
    validated.envelope,
    recoveryEndedAt,
  );
  return {
    found: true,
    ...recovered,
  };
}

/**
 * Hydrates the active browser tab session from sessionStorage safely.
 * Clears corrupted entries gracefully and returns a typed recovery outcome.
 */
export function hydrateSessionFromStorage(
  recoveryEndedAt: string,
  storage: BrowserStorageLike | null = getBrowserSessionStorage(),
): HydrateStorageOutcome {
  const markerRead = safeStorageGet(storage, ACTIVE_SESSION_NAMESPACE_KEY);
  if (!markerRead.ok || markerRead.value === null) {
    return { status: "empty" };
  }

  const marker = parseActiveMarker(markerRead.value);
  if (!marker) {
    safeStorageRemove(storage, ACTIVE_SESSION_NAMESPACE_KEY);
    return {
      status: "corrupted",
      reason: "invalid-structure",
      message: "Active mock session pointer was malformed and reset.",
    };
  }

  if (marker.mode === "guest") {
    return { status: "explicit-guest" };
  }

  const key = buildPersistedSessionKey(marker.namespace);
  const entryRead = safeStorageGet(storage, key);
  if (!entryRead.ok || entryRead.value === null) {
    safeStorageRemove(storage, ACTIVE_SESSION_NAMESPACE_KEY);
    return { status: "empty" };
  }

  const validated = parseAndValidatePersistedEnvelope(
    entryRead.value,
    marker.namespace,
  );
  if (!validated.ok) {
    safeStorageRemove(storage, key);
    safeStorageRemove(storage, ACTIVE_SESSION_NAMESPACE_KEY);
    return {
      status: "corrupted",
      reason: validated.reason,
      message: validated.message,
    };
  }

  const recovered = envelopeToRecoveredSession(
    validated.envelope,
    recoveryEndedAt,
  );
  return {
    status: "restored",
    ...recovered,
  };
}
