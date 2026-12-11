import { MOCK_AUTH_CONFIG } from "@/mock-data/fixtures/auth.fixture";
import {
  MOCK_AVATAR_OPTIONS,
  MOCK_CHARACTER_OPTIONS,
  ONBOARDING_FACTION_NOTE,
} from "@/mock-data/fixtures/onboarding.fixture";
import {
  simulateMockCompleteOnboarding,
  simulateMockHandleAvailability,
  simulateMockLogin,
  simulateMockPasswordReset,
  simulateMockRegister,
  validateMockHandleFormat,
} from "@/mock-data/mockClient";
import type {
  AvatarOption,
  FantasyCharacterOption,
  PlayerSessionSnapshot,
} from "@/types/platform";

/**
 * Auth & Onboarding Service Boundary.
 * Replace mock simulation imports with real backend auth/profile API requests later
 * without changing AuthGateView or OnboardingView.
 */
export function getAuthGateConfig() {
  return MOCK_AUTH_CONFIG;
}

export function getOnboardingCatalog(): {
  avatars: AvatarOption[];
  characters: FantasyCharacterOption[];
  teamPendingNote: string;
} {
  return {
    avatars: MOCK_AVATAR_OPTIONS,
    characters: MOCK_CHARACTER_OPTIONS,
    teamPendingNote: ONBOARDING_FACTION_NOTE,
  };
}

export function validateHandleFormat(rawHandle: string): string | null {
  return validateMockHandleFormat(rawHandle);
}

export function loginWithCredentials(
  email: string,
  credential: string,
  forceFailure = false
): Promise<PlayerSessionSnapshot> {
  return simulateMockLogin(email, credential, forceFailure);
}

export function registerStudentAccount(
  email: string,
  credential: string,
  confirmCredential: string,
  forceFailure = false
): Promise<PlayerSessionSnapshot> {
  return simulateMockRegister(email, credential, confirmCredential, forceFailure);
}

export function requestCredentialReset(
  email: string,
  forceFailure = false
): Promise<{ message: string }> {
  return simulateMockPasswordReset(email, forceFailure);
}

export function checkPlayerHandleAvailability(
  rawHandle: string,
  forceFailure = false
): Promise<{ available: boolean; normalizedHandle: string; message: string }> {
  return simulateMockHandleAvailability(rawHandle, forceFailure);
}

export function completeStudentOnboarding(
  input: {
    displayName: string;
    handle: string;
    avatarId: string;
    characterId: string;
    email?: string;
  },
  forceFailure = false
): Promise<PlayerSessionSnapshot> {
  return simulateMockCompleteOnboarding(input, forceFailure);
}
