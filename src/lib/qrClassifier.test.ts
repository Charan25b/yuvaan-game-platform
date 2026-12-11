import { describe, expect, it } from "vitest";
import {
  classifyQrPayload,
  MAX_MANUAL_QR_INPUT_LENGTH,
  validateManualQrInputShape,
} from "@/lib/qrClassifier";

describe("classifyQrPayload", () => {
  it("classifies all valid quest QR payloads (YUVAAN-LVL-1 through YUVAAN-LVL-6)", () => {
    for (const level of [1, 2, 3, 4, 5, 6] as const) {
      expect(classifyQrPayload(`YUVAAN-LVL-${level}`)).toEqual({
        kind: "quest",
        level,
      });
    }
  });

  it("trims whitespace and normalizes casing for quest payloads", () => {
    expect(classifyQrPayload("  yuvaan-lvl-1 \n")).toEqual({
      kind: "quest",
      level: 1,
    });
    expect(classifyQrPayload("\tYuvaan-Lvl-6  ")).toEqual({
      kind: "quest",
      level: 6,
    });
  });

  it("classifies out-of-range or malformed quest-like codes as unknown", () => {
    expect(classifyQrPayload("YUVAAN-LVL-0")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YUVAAN-LVL-7")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YUVAAN-LVL-10")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YUVAAN-LVL-")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YUVAAN-LVL-1-EXTRA")).toEqual({ kind: "unknown" });
  });

  it("classifies recognized mock YVN27 ticket references with trimming and case folding", () => {
    expect(classifyQrPayload("YVN27-FIN-8951")).toEqual({ kind: "ticket" });
    expect(classifyQrPayload("  yvn27-nga-1581  ")).toEqual({ kind: "ticket" });
    expect(classifyQrPayload("Yvn27-Evt-0004")).toEqual({ kind: "ticket" });
  });

  it("does not match malformed or non-listed YVN27 prefixes as ticket", () => {
    expect(classifyQrPayload("YVN27-ABC-1234")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YVN27-FIN-123")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YVN27-FIN-12345")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("YVN26-FIN-8951")).toEqual({ kind: "unknown" });
  });

  it("classifies SCAN-ERR, empty inputs, arbitrary text, and URLs as unknown", () => {
    expect(classifyQrPayload("SCAN-ERR")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("   \t\n ")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("UNRECOGNIZED-QR")).toEqual({ kind: "unknown" });
    expect(classifyQrPayload("https://example.com/yuvaan?code=YUVAAN-LVL-1")).toEqual({
      kind: "unknown",
    });
  });
});

describe("validateManualQrInputShape", () => {
  it("checks only non-empty and bounded length without payload format knowledge", () => {
    expect(validateManualQrInputShape("   ")).toEqual({
      valid: false,
      reason: "empty",
    });
    expect(
      validateManualQrInputShape("X".repeat(MAX_MANUAL_QR_INPUT_LENGTH + 1))
    ).toEqual({
      valid: false,
      reason: "oversized",
    });
    expect(validateManualQrInputShape("  https://example.com  ")).toEqual({
      valid: true,
      trimmed: "https://example.com",
    });
  });
});
