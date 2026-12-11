import type { GlobalLevel } from "@/types/platform";

/**
 * Pure QR & manual-code validator + classifier.
 * This is the single module in the codebase responsible for knowing accepted mock payload patterns
 * and enforcing the current 14-character maximum input limit.
 * Future backend contracts can replace pattern arrays and length limits cleanly here.
 */

export const MAX_QR_INPUT_LENGTH = 14;

/** Current illustrative quest QR payload formats (`YUVAAN-LVL-1` through `YUVAAN-LVL-6`, 12 chars). */
export const QUEST_QR_PATTERNS: readonly RegExp[] = [/^YUVAAN-LVL-([1-6])$/];

/**
 * Mock classification rule for existing human-readable ticket references only (`YVN27-(FIN|NGA|EVT)-<4 digits>`, 14 chars).
 * NOTE: Not confirmed as the final physical event-ticket QR payload format ([OPEN DECISION]).
 */
export const TICKET_REFERENCE_PATTERNS: readonly RegExp[] = [
  /^YVN27-(?:FIN|NGA|EVT)-\d{4}$/,
];

export type QrClassificationResult =
  | { kind: "quest"; level: GlobalLevel }
  | { kind: "ticket" }
  | { kind: "unknown" };

export type QrInputValidationResult =
  | { valid: true; trimmed: string }
  | { valid: false; reason: "empty" | "oversized" };

export type ValidatedQrEvaluationResult =
  | { kind: "rejected"; reason: "empty" | "oversized" }
  | {
      kind: "classified";
      trimmed: string;
      classification: QrClassificationResult;
    };

/**
 * Normalizes leading/trailing whitespace and validates length strictly against MAX_QR_INPUT_LENGTH (14).
 * Never truncates oversized input and does not contain quest/ticket format rules.
 */
export function validateQrInput(rawInput: string): QrInputValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, reason: "empty" };
  }
  if (trimmed.length > MAX_QR_INPUT_LENGTH) {
    return { valid: false, reason: "oversized" };
  }
  return { valid: true, trimmed };
}

/**
 * Trims and classifies raw QR/manual strings strictly without side effects.
 * Intended to be called only on inputs already within MAX_QR_INPUT_LENGTH.
 */
export function classifyQrPayload(rawInput: string): QrClassificationResult {
  const normalized = rawInput.trim().toUpperCase();
  if (!normalized || normalized.length > MAX_QR_INPUT_LENGTH) {
    return { kind: "unknown" };
  }

  for (const pattern of QUEST_QR_PATTERNS) {
    const match = normalized.match(pattern);
    if (match) {
      const level = Number(match[1]);
      if (level >= 1 && level <= 6) {
        return { kind: "quest", level: level as GlobalLevel };
      }
    }
  }

  for (const pattern of TICKET_REFERENCE_PATTERNS) {
    if (pattern.test(normalized)) {
      return { kind: "ticket" };
    }
  }

  return { kind: "unknown" };
}

/**
 * Shared guard + classification pipeline for both camera-decoded and manually entered QR inputs.
 * Rejects empty and oversized (> 14 char) inputs before invoking classification logic.
 */
export function evaluateQrInput(rawInput: string): ValidatedQrEvaluationResult {
  const shape = validateQrInput(rawInput);
  if (!shape.valid) {
    return { kind: "rejected", reason: shape.reason };
  }

  return {
    kind: "classified",
    trimmed: shape.trimmed,
    classification: classifyQrPayload(shape.trimmed),
  };
}

/** Builds sample quest codes strictly for development-only QrSimControls. */
export function buildMockQuestSamplePayload(level: GlobalLevel): string {
  const clamped = Math.min(6, Math.max(1, level));
  return `YUVAAN-LVL-${clamped}`;
}
