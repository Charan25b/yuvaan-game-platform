import { MOCK_AUTH_CONFIG } from "@/mock-data/fixtures/auth.fixture";
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import {
  MOCK_AVATAR_OPTIONS,
  MOCK_CHARACTER_OPTIONS,
  MOCK_TAKEN_HANDLES,
} from "@/mock-data/fixtures/onboarding.fixture";
import type { DevPresetId, PlayerSessionSnapshot } from "@/types/platform";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function validateMockCollegeEmail(email: string): string | null {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) {
    return "Enter your college email address.";
  }

  const basicEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!basicEmailPattern.test(trimmed)) {
    return "Enter a valid email address format.";
  }

  const domain = trimmed.split("@")[1] ?? "";
  const isApproved = MOCK_AUTH_CONFIG.approvedDomains.some(
    (allowed) => domain === allowed || domain.endsWith(`.${allowed}`)
  );

  if (!isApproved) {
    return `Use an approved college domain (mock expects @${MOCK_AUTH_CONFIG.approvedDomains.join(", @")}).`;
  }

  return null;
}

export function validateMockHandleFormat(rawHandle: string): string | null {
  const clean = rawHandle.trim().toLowerCase();
  if (!clean) {
    return "Choose a player handle.";
  }
  if (clean.length < 3 || clean.length > 18) {
    return "Handle must be between 3 and 18 characters.";
  }
  if (!/^[a-z0-9_]+$/.test(clean)) {
    return "Use only lowercase letters, numbers, and underscores.";
  }
  return null;
}

/**
 * Simple async helper simulating frontend data loading & connectivity failures.
 * Intentionally avoids repository patterns or backend API contracts.
 */
export async function fetchMockSessionSnapshot(
  presetId: DevPresetId,
  forceFailure?: boolean
): Promise<PlayerSessionSnapshot> {
  const preset = DEV_PRESETS[presetId];
  const shouldFail = forceFailure ?? preset.simulateNetworkFailure;
  await wait(shouldFail ? 650 : 280);

  if (shouldFail) {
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

export async function simulateMockLogin(
  email: string,
  credential: string,
  forceFailure = false
): Promise<PlayerSessionSnapshot> {
  await wait(450);

  if (forceFailure) {
    throw new Error("Unable to reach sign-in service (simulated campus connectivity issue).");
  }

  const emailError = validateMockCollegeEmail(email);
  if (emailError) {
    throw new Error(emailError);
  }

  if (credential.trim().length < 4) {
    throw new Error("Enter at least 4 characters for this mock credential check.");
  }

  return DEV_PRESETS["level-3-active"].snapshot;
}

export async function simulateMockRegister(
  email: string,
  credential: string,
  confirmCredential: string,
  forceFailure = false
): Promise<PlayerSessionSnapshot> {
  await wait(520);

  if (forceFailure) {
    throw new Error("Unable to create account right now (simulated connectivity issue).");
  }

  const emailError = validateMockCollegeEmail(email);
  if (emailError) {
    throw new Error(emailError);
  }

  if (credential.trim().length < 6) {
    throw new Error("Use at least 6 characters for your credential.");
  }

  if (credential !== confirmCredential) {
    throw new Error("Credentials do not match.");
  }

  const localHandle = (email.trim().split("@")[0] ?? "new_player")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .slice(0, 18);

  return {
    isAuthenticated: true,
    hasCompletedOnboarding: false,
    player: {
      id: "stu-mock-new",
      handle: localHandle || "new_player",
      displayName: localHandle || "New Student",
      avatarSrc: "/assets/avatar-adventurer.svg",
      factionId: null,
      factionName: "Team Pending",
      individualRank: null,
      factionContributionPoints: 0,
    },
    balances: {
      officialPoints: 0,
      redeemablePoints: 0,
    },
    availableCredits: 3,
    levelInfo: {
      currentLevel: 0,
      levelTitle: "Campus Drifter",
      officialScoreCap: 0,
      remainingCapRoom: 0,
      isCapReached: false,
      isOfficialScoringUnlocked: false,
    },
  };
}

export async function simulateMockPasswordReset(
  email: string,
  forceFailure = false
): Promise<{ message: string }> {
  await wait(480);

  if (forceFailure) {
    throw new Error("Could not send simulated reset request (campus network timeout).");
  }

  const emailError = validateMockCollegeEmail(email);
  if (emailError) {
    throw new Error(emailError);
  }

  return {
    message: `Simulated reset instructions prepared for ${email.trim().toLowerCase()}. No real email is sent in mock mode.`,
  };
}

export async function simulateMockHandleAvailability(
  rawHandle: string,
  forceFailure = false
): Promise<{ available: boolean; normalizedHandle: string; message: string }> {
  await wait(340);

  if (forceFailure) {
    throw new Error("Unable to check handle availability (simulated network issue).");
  }

  const formatError = validateMockHandleFormat(rawHandle);
  if (formatError) {
    throw new Error(formatError);
  }

  const normalized = rawHandle.trim().toLowerCase();
  const isTaken = (MOCK_TAKEN_HANDLES as readonly string[]).includes(normalized);

  return {
    available: !isTaken,
    normalizedHandle: normalized,
    message: isTaken
      ? `@${normalized} is already taken in mock roster.`
      : `@${normalized} is available.`,
  };
}

export async function simulateMockCompleteOnboarding(
  input: {
    displayName: string;
    handle: string;
    avatarId: string;
    characterId: string;
  },
  forceFailure = false
): Promise<PlayerSessionSnapshot> {
  await wait(520);

  if (forceFailure) {
    throw new Error("Could not finish onboarding (simulated campus connectivity issue).");
  }

  const cleanName = input.displayName.trim();
  if (cleanName.length < 2 || cleanName.length > 24) {
    throw new Error("Display name must be between 2 and 24 characters.");
  }

  const availability = await simulateMockHandleAvailability(input.handle, false);
  if (!availability.available) {
    throw new Error(availability.message);
  }

  const avatar =
    MOCK_AVATAR_OPTIONS.find((item) => item.id === input.avatarId) ??
    MOCK_AVATAR_OPTIONS[0];
  const character =
    MOCK_CHARACTER_OPTIONS.find((item) => item.id === input.characterId) ??
    MOCK_CHARACTER_OPTIONS[0];

  return {
    isAuthenticated: true,
    hasCompletedOnboarding: true,
    player: {
      id: "stu-mock-onboarded",
      handle: availability.normalizedHandle,
      displayName: cleanName,
      avatarSrc: avatar.src,
      characterId: character.id,
      characterName: character.name,
      factionId: null,
      factionName: "Team Pending",
      individualRank: null,
      factionContributionPoints: 0,
    },
    balances: {
      officialPoints: 0,
      redeemablePoints: 0,
    },
    availableCredits: 3,
    levelInfo: {
      currentLevel: 0,
      levelTitle: "Campus Drifter",
      officialScoreCap: 0,
      remainingCapRoom: 0,
      isCapReached: false,
      isOfficialScoringUnlocked: false,
    },
  };
}
