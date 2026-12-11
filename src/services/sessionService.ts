import {
  classifyQrPayload,
  evaluateQrInput,
  type QrClassificationResult,
  type ValidatedQrEvaluationResult,
} from "@/lib/qrClassifier";
import {
  getIllustrativeLevelTier,
  ILLUSTRATIVE_LEVEL_TIERS,
  LEVELS_QUEST_COPY,
} from "@/mock-data/fixtures/levels.fixture";
import { getInitialInventoryForSnapshot } from "@/mock-data/fixtures/store.fixture";
import {
  simulateMockAttemptLaunch,
  simulateMockConnectivityCheck,
  simulateMockQrProbe,
  simulateMockStoreRedemption,
} from "@/mock-data/mockClient";
import { UNAUTHENTICATED_SESSION_SNAPSHOT } from "@/mock-data/sessionDefaults";
import type {
  GameRunMode,
  GlobalLevel,
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  QrScanResult,
  StorePurchaseResult,
  StoreRewardItem,
} from "@/types/platform";

/**
 * Session, Level Progression, and Campus QR Service Boundary.
 * Keeps UI components and MockSessionContext decoupled from underlying fixture files.
 */
export const SESSION_DEFAULT_SNAPSHOT: PlayerSessionSnapshot =
  UNAUTHENTICATED_SESSION_SNAPSHOT;

const ACTIVE_SESSION_DATA_SOURCE: "mock" | "api" = "mock";

/**
 * Single source of truth indicating whether QR verification uses local mock services.
 * Automatically flips to false when real backend verification replaces mockClient calls here.
 */
export function isQrPreviewModeActive(): boolean {
  return ACTIVE_SESSION_DATA_SOURCE === "mock";
}

export function classifyScannedQr(rawPayload: string): QrClassificationResult {
  return classifyQrPayload(rawPayload);
}

export function evaluateScannedQr(
  rawPayload: string
): ValidatedQrEvaluationResult {
  return evaluateQrInput(rawPayload);
}

export function getLevelQuestData() {
  return {
    tiers: ILLUSTRATIVE_LEVEL_TIERS,
    copy: LEVELS_QUEST_COPY,
  };
}

export function getLevelTierMetadata(level: GlobalLevel) {
  return getIllustrativeLevelTier(level);
}

export function deriveInitialInventory(
  snapshot: PlayerSessionSnapshot
): OwnerInventoryItem[] {
  return getInitialInventoryForSnapshot(snapshot);
}

export function checkSessionConnectivity(shouldFail = false): Promise<void> {
  return simulateMockConnectivityCheck(shouldFail);
}

export function authorizeAttemptLaunch(
  mode: GameRunMode,
  snapshot: PlayerSessionSnapshot
): Promise<{ grantedMode: GameRunMode }> {
  return simulateMockAttemptLaunch(mode, snapshot);
}

export function probeCampusQrCode(
  qrPayload: string,
  snapshot: PlayerSessionSnapshot,
  forceFailure = false
): Promise<QrScanResult> {
  return simulateMockQrProbe(qrPayload, snapshot, forceFailure);
}

export function processStoreRedemption(
  reward: StoreRewardItem,
  snapshot: PlayerSessionSnapshot,
  method: "redeemable-points" | "real-money-placeholder"
): Promise<StorePurchaseResult> {
  return simulateMockStoreRedemption(reward, snapshot, method);
}
