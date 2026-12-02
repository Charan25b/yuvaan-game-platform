import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import type { DevPresetId, PlayerSessionSnapshot } from "@/types/platform";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Simple async helper simulating frontend data loading & connectivity failures.
 * Intentionally avoids repository patterns or backend API contracts.
 */
export async function fetchMockSessionSnapshot(
  presetId: DevPresetId,
  forceFailure = false
): Promise<PlayerSessionSnapshot> {
  await wait(forceFailure ? 650 : 280);

  const preset = DEV_PRESETS[presetId];
  if (forceFailure || preset.simulateNetworkFailure) {
    throw new Error("Simulated campus network timeout. Please retry.");
  }

  return preset.snapshot;
}

export async function simulateMockQrProbe(
  qrPayload: string,
  forceFailure = false
): Promise<{ status: "valid" | "already-unlocked" | "invalid"; message: string }> {
  await wait(550);

  if (forceFailure) {
    throw new Error("Unable to reach verification service (simulated offline mode).");
  }

  const normalized = qrPayload.trim().toUpperCase();
  if (normalized === "YUVAAN-LVL-4") {
    return {
      status: "valid",
      message: "Simulated valid QR detected! (Full Level unlock flows arrive in Phase 5.)",
    };
  }
  if (normalized === "YUVAAN-LVL-1") {
    return {
      status: "already-unlocked",
      message: "Simulated already-unlocked level QR.",
    };
  }
  return {
    status: "invalid",
    message: "Simulated unrecognized QR code.",
  };
}
