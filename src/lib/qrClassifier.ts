import type { GlobalLevel } from "@/types/platform";

/**
 * Pure QR & manual-code classifier.
 * This is the single module in the codebase responsible for knowing accepted mock payload patterns.
 * Future backend contracts can swap pattern arrays cleanly here without touching components.
 */

export const MAX_MANUAL_QR_INPUT_LENGTH = 160;

/** Current illustrative quest QR payload formats (`YUVAAN-LVL-1` through `YUVAAN-LVL-6`). */
export const QUEST_QR_PATTERNS: readonly RegExp[] = [/^YUVAAN-LVL-([1-6])$/];

/**
 * Mock classification rule for existing human-readable ticket references only (`YVN27-(FIN|NGA|EVT)-<4 digits>`).
 * NOTE: Not confirmed as the final physical event-ticket QR payload format ([OPEN DECISION]).
 */
export const TICKET_REFERENCE_PATTERNS: readonly RegExp[] = [
  /^YVN27-(?:FIN|NGA|EVT)-\d{4}$/,
];

export type QrClassificationResult =
  | { kind: "quest"; level: GlobalLevel }
  | { kind: "ticket" }
  | { kind: "unknown" };

export type ManualQrInputShapeResult =
  | { valid: true; trimmed: string }
  | { valid: false; reason: "empty" | "oversized" };

/** Trims and classifies raw QR/manual strings strictly without side effects. */
export function classifyQrPayload(rawInput: string): QrClassificationResult {
  const normalized = rawInput.trim().toUpperCase();
  if (!normalized) {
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

/** Validates only form-level text shape (non-empty and bounded length), never payload semantics. */
export function validateManualQrInputShape(
  rawInput: string
): ManualQrInputShapeResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, reason: "empty" };
  }
  if (trimmed.length > MAX_MANUAL_QR_INPUT_LENGTH) {
    return { valid: false, reason: "oversized" };
  }
  return { valid: true, trimmed };
}

/** Builds sample quest codes strictly for development-only QrSimControls. */
export function buildMockQuestSamplePayload(level: GlobalLevel): string {
  const clamped = Math.min(6, Math.max(1, level));
  return `YUVAAN-LVL-${clamped}`;
}
