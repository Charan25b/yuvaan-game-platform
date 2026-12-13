import { MOCK_AUTH_CONFIG } from "@/mock-data/fixtures/auth.fixture";
import { ILLUSTRATIVE_FACTIONS } from "@/mock-data/fixtures/factions.fixture";
import {
  MOCK_AVATAR_OPTIONS,
  ONBOARDING_ASSIGNMENT_NOTE,
} from "@/mock-data/fixtures/onboarding.fixture";
import {
  resolveOrganizerAssignedIdentity,
  simulateMockCompleteOnboarding,
  simulateMockHandleAvailability,
  simulateMockLogin,
  simulateMockPasswordReset,
  simulateMockRegister,
  validateMockHandleFormat,
  type OrganizerAssignmentLookupOverrides,
} from "@/mock-data/mockClient";
import type {
  AvatarOption,
  FactionSummary,
  FantasyCharacterOption,
  PlayerSessionSnapshot,
} from "@/types/platform";

export type { OrganizerAssignmentLookupOverrides };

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
  assignmentNote: string;
} {
  return {
    avatars: MOCK_AVATAR_OPTIONS,
    assignmentNote: ONBOARDING_ASSIGNMENT_NOTE,
  };
}

export function getOrganizerAssignedPreview(
  account: { email?: string; playerId?: string },
  organizerOverrides?: OrganizerAssignmentLookupOverrides
): {
  character: FantasyCharacterOption;
  team: FactionSummary;
} {
  const { character, mapping } = resolveOrganizerAssignedIdentity(
    account,
    organizerOverrides
  );
  const team = ILLUSTRATIVE_FACTIONS.find((f) => f.id === mapping.teamId);
  if (!team) {
    throw new Error(`Missing Team summary for "${mapping.teamId}".`);
  }
  return { character, team };
}

export function validateHandleFormat(rawHandle: string): string | null {
  return validateMockHandleFormat(rawHandle);
}

export function loginWithCredentials(
  email: string,
  credential: string,
  forceFailure = false,
  organizerOverrides?: OrganizerAssignmentLookupOverrides
): Promise<PlayerSessionSnapshot> {
  return simulateMockLogin(email, credential, forceFailure, organizerOverrides);
}

export function registerStudentAccount(
  email: string,
  credential: string,
  confirmCredential: string,
  forceFailure = false,
  organizerOverrides?: OrganizerAssignmentLookupOverrides
): Promise<PlayerSessionSnapshot> {
  return simulateMockRegister(
    email,
    credential,
    confirmCredential,
    forceFailure,
    organizerOverrides
  );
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
    email?: string;
    playerId?: string;
  },
  forceFailure = false,
  organizerOverrides?: OrganizerAssignmentLookupOverrides
): Promise<PlayerSessionSnapshot> {
  return simulateMockCompleteOnboarding(input, forceFailure, organizerOverrides);
}
