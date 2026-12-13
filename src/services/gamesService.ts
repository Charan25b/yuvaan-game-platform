import { getGameAdapterSpec } from "@/games/registry";
import { formatNumber } from "@/lib/format";
import { ILLUSTRATIVE_GAMES } from "@/mock-data/fixtures/games.fixture";
import { classifyOfficialScoringOutcome } from "@/mock-data/scoringEngine";
import type {
  CompletedGameAttemptRecord,
  GameAdapterSpec,
  GameRunMode,
  GameRunStatEntry,
  GlobalLevel,
  MiniGameCatalogItem,
  OfficialScoringOutcome,
  PlayerSessionSnapshot,
} from "@/types/platform";

export const DEFAULT_STAGE_INIT_TIMEOUT_MS = 10_000;

export interface CompletedAttemptOutcomeView {
  attemptId: string;
  runMode: GameRunMode;
  rawRunScore: number;
  officialOutcome: OfficialScoringOutcome;
  officialPointsAwarded: number;
  redeemablePointsAwarded: number;
  showcaseScore: number;
  updatedOfficialBalance: number;
  updatedRedeemableBalance: number;
  officialScoreCap: number | null;
  remainingCapRoom: number | null;
  isCapReached: boolean;
  unlockedLevel: GlobalLevel;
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

export interface StageCallbackCheckInput {
  callbackRunId: number;
  callbackAttemptId: string | null;
  activeRunId: number;
  activeAttemptId: string | null;
  completedRunIds: ReadonlySet<number>;
  retiredAttemptIds: ReadonlySet<string>;
}

/**
 * Games & Gameplay Adapter Service Boundary.
 * Supplies catalog items with dynamic session personal bests and adapter metadata.
 */
export function getArenaGamesForPlayer(
  isAuthenticated: boolean,
  gameStatsBySlug: Record<string, GameRunStatEntry> = {}
): MiniGameCatalogItem[] {
  return ILLUSTRATIVE_GAMES.map((game) => ({
    ...game,
    personalBestScore: isAuthenticated
      ? (gameStatsBySlug[game.slug]?.personalBestScore ?? null)
      : null,
  }));
}

export function getPlayableGameMeta(slug: string): MiniGameCatalogItem | null {
  return ILLUSTRATIVE_GAMES.find((game) => game.slug === slug) ?? null;
}

export function getPlayableGameAdapter(slug: string): GameAdapterSpec {
  const spec = getGameAdapterSpec(slug);
  return {
    ...spec,
    initTimeoutMs: spec.initTimeoutMs ?? DEFAULT_STAGE_INIT_TIMEOUT_MS,
  };
}

/**
 * Ensures a stage lifecycle callback (completion, error, or timeout) corresponds
 * to the currently active launched stage instance and is neither duplicated nor retired.
 */
export function canAcceptStageTerminalCallback(
  input: StageCallbackCheckInput
): boolean {
  if (!input.callbackAttemptId || !input.activeAttemptId) {
    return false;
  }
  if (input.callbackRunId !== input.activeRunId) {
    return false;
  }
  if (input.callbackAttemptId !== input.activeAttemptId) {
    return false;
  }
  if (input.completedRunIds.has(input.callbackRunId)) {
    return false;
  }
  if (input.retiredAttemptIds.has(input.callbackAttemptId)) {
    return false;
  }
  return true;
}

/** Backwards-compatible alias focused specifically on completion callbacks */
export function canAcceptStageGameOver(input: StageCallbackCheckInput): boolean {
  return canAcceptStageTerminalCallback(input);
}

/**
 * Strips stack frames and technical traces so internal adapter messages stored
 * for diagnostics stay concise and safe, never raw stack dumps.
 */
export function sanitizeStageErrorReason(rawMessage: unknown): string {
  if (typeof rawMessage !== "string") {
    return "Stage runtime execution error.";
  }
  const firstLine = rawMessage.split(/\r?\n/)[0]?.trim() ?? "";
  if (
    !firstLine ||
    /\bat\s+\S+\s+\(/.test(firstLine) ||
    /(TypeError|ReferenceError|SyntaxError|RangeError):/i.test(firstLine) ||
    /[A-Za-z]:\\|\/src\/|\.tsx?:\d+/.test(firstLine)
  ) {
    return "Stage runtime execution error.";
  }
  return firstLine.slice(0, 140);
}

export const STAGE_FAILURE_USER_COPY = {
  runtimeError:
    "The game ran into an unexpected issue and this attempt ended early. No points were awarded.",
  timeoutError:
    "The game took too long to load, so this attempt could not start. No points were awarded.",
} as const;

/**
 * Builds post-game presentation strictly from a committed CompletedGameAttemptRecord
 * and its post-settlement session snapshot (never reading stale closure snapshots).
 */
export function buildRunOutcomeView(
  record: CompletedGameAttemptRecord,
  committedSnapshot: PlayerSessionSnapshot
): CompletedAttemptOutcomeView {
  const { scoringResult } = record;
  const officialOutcome = classifyOfficialScoringOutcome(scoringResult);
  const updatedOfficialBalance = scoringResult.updatedOfficialPoints;
  const updatedRedeemableBalance = committedSnapshot.balances.redeemablePoints;
  const unlockedLevel = scoringResult.unlockedLevel;
  const nextQrLevel = unlockedLevel < 6 ? unlockedLevel : null;

  if (officialOutcome === "decorative") {
    return {
      attemptId: record.attemptId,
      runMode: "decorative",
      rawRunScore: scoringResult.rawScore,
      officialOutcome,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: scoringResult.showcaseScore,
      updatedOfficialBalance,
      updatedRedeemableBalance,
      officialScoreCap: scoringResult.officialCap,
      remainingCapRoom: scoringResult.remainingCapRoomAfter,
      isCapReached: scoringResult.isCapReached,
      unlockedLevel,
      officialStatusLabel: "0 pts (Decorative)",
      officialDetail:
        "No Official Competition Points earned in Decorative Mode (competition ranking only).",
      redeemableStatusLabel: "0 pts (Decorative)",
      redeemableDetail:
        "No Redeemable Game Points earned in Decorative Mode (only currency spendable in Store).",
      decorativeStatusLabel: `${formatNumber(scoringResult.showcaseScore)} Showcase Score`,
      decorativeDetail:
        "Per-attempt Showcase Score for this run only (not a spendable wallet or cumulative score).",
      needsQrScan: false,
      nextQrLevel: null,
      creditsRemainingAfterRun: committedSnapshot.availableCredits,
    };
  }

  const officialAwarded = scoringResult.officialPointsAwarded;
  const redeemableAwarded = scoringResult.redeemablePointsAwarded;
  const cap = scoringResult.officialCap;
  const remainingRoom = scoringResult.remainingCapRoomAfter;

  let officialStatusLabel = `+${formatNumber(officialAwarded)} pts`;
  let officialDetail = "";
  let needsQrScan = false;

  if (officialOutcome === "qr-locked") {
    officialStatusLabel = "+0 pts (Level 0 QR Locked)";
    officialDetail = `Updated Official balance: ${formatNumber(updatedOfficialBalance)} pts. Scan Level 0 QR before playing to unlock Level 1 and Official Competition Points.`;
    needsQrScan = true;
  } else if (officialOutcome === "cap-already-reached") {
    officialStatusLabel = `+0 pts (LVL ${unlockedLevel} Cap Reached)`;
    officialDetail = `Updated Official balance: ${formatNumber(updatedOfficialBalance)} / ${formatNumber(cap ?? 0)} pts (0 pts room left — level cap reached). Scan Level ${nextQrLevel} QR for Level ${unlockedLevel + 1}.`;
    needsQrScan = true;
  } else if (officialOutcome === "partially-clamped") {
    officialStatusLabel = `+${formatNumber(officialAwarded)} pts (Cap Reached)`;
    officialDetail = `Awarded remaining ${formatNumber(officialAwarded)} of ${formatNumber(scoringResult.officialCalculatedPoints)} calculated pts. Updated Official balance: ${formatNumber(updatedOfficialBalance)} / ${formatNumber(cap ?? 0)} pts (0 room left — level cap reached).`;
    needsQrScan = true;
  } else if (scoringResult.isCapReached) {
    officialStatusLabel = `+${formatNumber(officialAwarded)} pts (Cap Reached)`;
    officialDetail = `Updated Official balance: ${formatNumber(updatedOfficialBalance)} / ${formatNumber(cap ?? 0)} pts (0 room left — LVL ${unlockedLevel} cap reached). Scan Level ${nextQrLevel} QR next.`;
    needsQrScan = true;
  } else if (cap === null) {
    officialStatusLabel = `+${formatNumber(officialAwarded)} pts`;
    officialDetail = `Updated Official balance: ${formatNumber(updatedOfficialBalance)} pts · Level 6 Uncapped Official Competition scoring.`;
  } else {
    officialStatusLabel = `+${formatNumber(officialAwarded)} pts`;
    officialDetail = `Updated Official balance: ${formatNumber(updatedOfficialBalance)} pts · Remaining LVL ${unlockedLevel} cap room: ${formatNumber(remainingRoom ?? 0)} / ${formatNumber(cap)} pts.`;
  }

  let redeemableDetail: string;
  if (unlockedLevel === 0) {
    redeemableDetail = `Added to spendable Store currency (balance: ${formatNumber(updatedRedeemableBalance)} pts). Credited runs earn Redeemable Points even at Level 0.`;
  } else if (scoringResult.isCapReached) {
    redeemableDetail = `Added to spendable Store currency (balance: ${formatNumber(updatedRedeemableBalance)} pts). Reaching your Official cap never stops Redeemable earnings.`;
  } else {
    redeemableDetail = `Added to spendable Store currency (updated balance: ${formatNumber(updatedRedeemableBalance)} pts).`;
  }

  return {
    attemptId: record.attemptId,
    runMode: "credited",
    rawRunScore: scoringResult.rawScore,
    officialOutcome,
    officialPointsAwarded: officialAwarded,
    redeemablePointsAwarded: redeemableAwarded,
    showcaseScore: 0,
    updatedOfficialBalance,
    updatedRedeemableBalance,
    officialScoreCap: cap,
    remainingCapRoom: remainingRoom,
    isCapReached: scoringResult.isCapReached,
    unlockedLevel,
    officialStatusLabel,
    officialDetail,
    redeemableStatusLabel: `+${formatNumber(redeemableAwarded)} pts`,
    redeemableDetail,
    decorativeStatusLabel: "0 Showcase Score",
    decorativeDetail:
      "Credited run — earned points are tracked separately in Official & Redeemable cards.",
    needsQrScan,
    nextQrLevel: needsQrScan ? nextQrLevel : null,
    creditsRemainingAfterRun: committedSnapshot.availableCredits,
  };
}
