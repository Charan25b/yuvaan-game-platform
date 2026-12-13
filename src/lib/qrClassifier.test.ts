import { describe, expect, it } from "vitest";
import { QR_SCANNER_COPY } from "@/constants/qrAndVouchers";
import {
  buildMockQuestSamplePayload,
  classifyQrPayload,
  evaluateQrInput,
  MAX_QR_INPUT_LENGTH,
  validateQrInput,
  type QrGateLevel,
} from "@/lib/qrClassifier";
import { probeCampusQrCode } from "@/services/sessionService";
import type { PlayerSessionSnapshot } from "@/types/platform";

const SAMPLE_AUTH_SNAPSHOT: PlayerSessionSnapshot = {
  isAuthenticated: true,
  hasCompletedOnboarding: true,
  player: {
    id: "stu-test",
    handle: "tester",
    displayName: "Tester",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterId: "nyx",
    characterName: "Character D",
    factionId: "cobalt-crest",
    factionName: "Team 4",
    individualRank: null,
    factionContributionPoints: 0,
  },
  balances: { officialPoints: 0, redeemablePoints: 0 },
  availableCredits: 3,
  levelInfo: {
    currentLevel: 0,
    levelTitle: "Level 0",
    officialScoreCap: 0,
    remainingCapRoom: 0,
    isCapReached: false,
    isOfficialScoringUnlocked: false,
  },
};

describe("MAX_QR_INPUT_LENGTH", () => {
  it("is strictly set to 14 characters matching current mock formats", () => {
    expect(MAX_QR_INPUT_LENGTH).toBe(14);
  });
});

describe("classifyQrPayload", () => {
  it("classifies all valid 12-character stage-gate quest QR payloads (YUVAAN-LVL-0 unlocks 1 through YUVAAN-LVL-5 unlocks 6)", () => {
    for (const qrLevel of [0, 1, 2, 3, 4, 5] as const satisfies readonly QrGateLevel[]) {
      const payload = `YUVAAN-LVL-${qrLevel}`;
      expect(payload.length).toBe(12);
      expect(classifyQrPayload(payload)).toEqual({
        kind: "quest",
        qrLevel,
        unlocksLevel: qrLevel + 1,
      });
    }
  });

  it("trims whitespace and normalizes casing for quest payloads", () => {
    expect(classifyQrPayload("  yuvaan-lvl-0 \n")).toEqual({
      kind: "quest",
      qrLevel: 0,
      unlocksLevel: 1,
    });
    expect(classifyQrPayload("\tYuvaan-Lvl-5  ")).toEqual({
      kind: "quest",
      qrLevel: 5,
      unlocksLevel: 6,
    });
  });

  it("classifies out-of-range or malformed quest-like codes within limit as unknown", () => {
    expect(classifyQrPayload("YUVAAN-LVL-6")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YUVAAN-LVL-7")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YUVAAN-LVL-10")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YUVAAN-LVL-")).toEqual({ kind: "unknown" });
  });

  it("builds stage-gate dev simulator payloads clamped to YUVAAN-LVL-0..5", () => {
    expect(buildMockQuestSamplePayload(0)).toBe("YUVAAN-LVL-0");
    expect(buildMockQuestSamplePayload(1)).toBe("YUVAAN-LVL-1");
    expect(buildMockQuestSamplePayload(5)).toBe("YUVAAN-LVL-5");
    expect(buildMockQuestSamplePayload(6)).toBe("YUVAAN-LVL-5");
  });

  it("classifies 14-character recognized mock YVN27 ticket references with trimming and case folding", () => {
    expect("YVN27-FIN-8951".length).toBe(14);
    expect(classifyQrPayload("YVN27-FIN-8951")).toEqual({ kind: "ticket" });
    expect(classifyQrPayload("  yvn27-nga-1581  ")).toEqual({ kind: "ticket" });
    expect(classifyQrPayload("Yvn27-Evt-0004")).toEqual({ kind: "ticket" });
  });

  it("does not match malformed or non-listed YVN27 prefixes as ticket", () => {
    expect(classifyQrPayload("YVN27-ABC-1234")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YVN27-FIN-123")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YVN26-FIN-8951")).toEqual({ kind: "unknown" });
  });

  it("classifies SCAN-ERR, empty inputs, and short unknown text/URLs within 14 chars as unknown", () => {
    expect(classifyQrPayload("SCAN-ERR")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("   \t\n ")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("UNKNOWN-QR")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("http://a.co/q")).toEqual({ kind: "unknown" });
  });
});

describe("validateQrInput & evaluateQrInput (14-char length guard)", () => {
  it("rejects empty and whitespace-only inputs", () => {
    expect(validateQrInput("")).toEqual({ valid: false, reason: "empty" });
    expect(validateQrInput("   \t\n ")).toEqual({
      valid: false,
      reason: "empty",
    });
    expect(evaluateQrInput("   ")).toEqual({
      kind: "rejected",
      reason: "empty",
    });
  });

  it("accepts 12-character quest payloads and 14-character ticket references (including surrounding whitespace)", () => {
    expect(evaluateQrInput("  YUVAAN-LVL-2  ")).toEqual({
      kind: "classified",
      trimmed: "YUVAAN-LVL-2",
      classification: { kind: "quest", qrLevel: 2, unlocksLevel: 3 },
    });
    expect(evaluateQrInput("  YVN27-FIN-8951  ")).toEqual({
      kind: "classified",
      trimmed: "YVN27-FIN-8951",
      classification: { kind: "ticket" },
    });
  });

  it("rejects 15-character, 50-character, and 100-character inputs without truncation", () => {
    for (const length of [15, 50, 100]) {
      const oversized = "X".repeat(length);
      expect(validateQrInput(oversized)).toEqual({
        valid: false,
        reason: "oversized",
      });
      expect(evaluateQrInput(oversized)).toEqual({
        kind: "rejected",
        reason: "oversized",
      });
    }

    expect(evaluateQrInput("YVN27-FIN-89510")).toEqual({
      kind: "rejected",
      reason: "oversized",
    });
    expect(evaluateQrInput("YUVAAN-LVL-1-XY")).toEqual({
      kind: "rejected",
      reason: "oversized",
    });
  });

  it("rejects oversized camera-decoded payloads without classifying them as ordinary unknown codes", async () => {
    const cameraOversizedUrl =
      "https://example.com/posters/yuvaan-quest?code=YUVAAN-LVL-1";
    expect(cameraOversizedUrl.length).toBeGreaterThan(14);

    const evaluated = evaluateQrInput(cameraOversizedUrl);
    expect(evaluated).toEqual({ kind: "rejected", reason: "oversized" });
    expect(evaluated.kind).not.toBe("classified");

    const probeOutcome = await probeCampusQrCode(
      cameraOversizedUrl,
      SAMPLE_AUTH_SNAPSHOT
    );
    expect(probeOutcome).toEqual({
      status: "invalid",
      message: QR_SCANNER_COPY.oversizedCodeError,
    });
    expect(probeOutcome.message).not.toBe(QR_SCANNER_COPY.invalidMessage);
  });

  it("routes normal unknown text within 14 characters to unknown classification cleanly", () => {
    expect(evaluateQrInput("UNKNOWN-QR")).toEqual({
      kind: "classified",
      trimmed: "UNKNOWN-QR",
      classification: { kind: "unknown" },
    });
    expect(evaluateQrInput("http://a.co/q")).toEqual({
      kind: "classified",
      trimmed: "http://a.co/q",
      classification: { kind: "unknown" },
    });
  });
});
