import { describe, expect, it } from "vitest";
import {
  CHARACTER_TEAM_ASSIGNMENTS,
  VALID_CHARACTER_IDS,
  VALID_TEAM_IDS,
  assertValidPlayerCharacterTeam,
  deriveTeamIdFromCharacterId,
  deriveTeamNameFromCharacterId,
  getCharacterIdForTeam,
  getCharacterTeamMapping,
  isValidCharacterId,
  isValidTeamId,
  validateCharacterTeamMappings,
  validatePlayerCharacterTeamAssignment,
} from "@/mock-data/characterTeamMapping";
import { DEV_LEADERBOARD_PRESETS } from "@/mock-data/fixtures/devLeaderboardPresets.fixture";
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import { ILLUSTRATIVE_FACTIONS } from "@/mock-data/fixtures/factions.fixture";
import {
  ILLUSTRATIVE_LEADERBOARD_ROSTER,
  validateLeaderboardFixtureConsistency,
} from "@/mock-data/fixtures/leaderboard.fixture";
import { MOCK_CHARACTER_OPTIONS } from "@/mock-data/fixtures/onboarding.fixture";
import { resolveOrganizerAssignedIdentity } from "@/mock-data/mockClient";
import { UNAUTHENTICATED_SESSION_SNAPSHOT } from "@/mock-data/sessionDefaults";
import {
  completeStudentOnboarding,
  getOnboardingCatalog,
  getOrganizerAssignedPreview,
  loginWithCredentials,
  registerStudentAccount,
} from "@/services/authService";
import {
  getHomePlayerStanding,
  getLeaderboardsData,
  getTeamCharacterPreview,
  getTeamsCatalog,
} from "@/services/leaderboardService";
import { getOwnerProfile, getPublicProfile } from "@/services/profileService";
import type { LeaderboardRosterMember, PlayerSessionSnapshot } from "@/types/platform";

function buildCompetitorSnapshot(
  overrides: Partial<NonNullable<PlayerSessionSnapshot["player"]>>,
  officialPoints = 400
): PlayerSessionSnapshot {
  const charId = overrides.characterId ?? "kaelen";
  const mapping = getCharacterTeamMapping(charId);
  return {
    isAuthenticated: true,
    hasCompletedOnboarding: true,
    player: {
      id: "stu-map-test",
      handle: "map_tester",
      displayName: "Map Tester",
      avatarSrc: "/assets/avatar-adventurer.svg",
      characterId: charId,
      characterName: mapping?.characterName ?? "Character A",
      factionId: mapping?.teamId ?? "ember-forge",
      factionName: mapping?.teamName ?? "Team 1",
      individualRank: null,
      factionContributionPoints: 0,
      ...overrides,
    },
    balances: { officialPoints, redeemablePoints: 100 },
    availableCredits: 3,
    levelInfo: {
      currentLevel: 2,
      levelTitle: "Level 2",
      officialScoreCap: 1000,
      remainingCapRoom: 1000 - officialPoints,
      isCapReached: false,
      isOfficialScoringUnlocked: true,
    },
  };
}

describe("Four-Team, One-to-One Character Assignment Rule", () => {
  it("1 & 2. defines a strict 4-character to 4-Team bijection in both directions", () => {
    expect(CHARACTER_TEAM_ASSIGNMENTS).toHaveLength(4);
    expect(MOCK_CHARACTER_OPTIONS).toHaveLength(4);
    expect(ILLUSTRATIVE_FACTIONS).toHaveLength(4);
    expect(VALID_CHARACTER_IDS.size).toBe(4);
    expect(VALID_TEAM_IDS.size).toBe(4);

    const check = validateCharacterTeamMappings(
      CHARACTER_TEAM_ASSIGNMENTS.map((entry) => ({
        characterId: entry.characterId,
        teamId: entry.teamId,
      }))
    );
    expect(check).toEqual({ valid: true });

    for (const entry of CHARACTER_TEAM_ASSIGNMENTS) {
      expect(isValidCharacterId(entry.characterId)).toBe(true);
      expect(isValidTeamId(entry.teamId)).toBe(true);
      expect(deriveTeamIdFromCharacterId(entry.characterId)).toBe(entry.teamId);
      expect(deriveTeamNameFromCharacterId(entry.characterId)).toBe(entry.teamName);
      expect(getCharacterIdForTeam(entry.teamId)).toBe(entry.characterId);
    }
  });

  it("3. rejects duplicate mappings, multiple characters mapped to one Team, and unknown IDs, while giving same-character players the same Team", () => {
    const dupChar = validateCharacterTeamMappings([
      { characterId: "kaelen", teamId: "ember-forge" },
      { characterId: "kaelen", teamId: "astral-weave" },
      { characterId: "vorn", teamId: "verdant-pact" },
      { characterId: "nyx", teamId: "cobalt-crest" },
    ]);
    expect(dupChar.valid).toBe(false);

    const sharedTeam = validateCharacterTeamMappings([
      { characterId: "kaelen", teamId: "ember-forge" },
      { characterId: "lyra", teamId: "ember-forge" },
      { characterId: "vorn", teamId: "verdant-pact" },
      { characterId: "nyx", teamId: "cobalt-crest" },
    ]);
    expect(sharedTeam.valid).toBe(false);

    const unknownIds = validateCharacterTeamMappings([
      { characterId: "ghost", teamId: "ember-forge" },
      { characterId: "lyra", teamId: "unknown-team" },
      { characterId: "vorn", teamId: "verdant-pact" },
      { characterId: "nyx", teamId: "cobalt-crest" },
    ]);
    expect(unknownIds.valid).toBe(false);

    // Every roster member with nyx belongs exclusively to cobalt-crest (Team 4)
    const nyxMembers = ILLUSTRATIVE_LEADERBOARD_ROSTER.filter(
      (member) => member.characterId === "nyx"
    );
    expect(nyxMembers.length).toBeGreaterThanOrEqual(4);
    for (const member of nyxMembers) {
      expect(member.factionId).toBe("cobalt-crest");
    }
  });

  it("4 & 5. uses organizer assignment without user character or Team selection and rejects contradictory Teams", async () => {
    const catalog = getOnboardingCatalog();
    expect("characters" in catalog).toBe(false);
    expect("teamPendingNote" in catalog).toBe(false);
    expect(catalog.avatars.length).toBeGreaterThanOrEqual(4);

    // Explicitly verify organizer lookup covers all 4 Teams cleanly without hashing/randomness
    const p1 = getOrganizerAssignedPreview({ email: "team1@iiitg.ac.in" });
    const p2 = getOrganizerAssignedPreview({ email: "team2@iiitg.ac.in" });
    const p3 = getOrganizerAssignedPreview({ email: "team3@iiitg.ac.in" });
    const p4 = getOrganizerAssignedPreview({ email: "team4@iiitg.ac.in" });
    expect([p1.team.id, p2.team.id, p3.team.id, p4.team.id]).toEqual([
      "ember-forge",
      "astral-weave",
      "verdant-pact",
      "cobalt-crest",
    ]);

    // Registering & onboarding scout@iiitg.ac.in derives nyx -> cobalt-crest / Team 4
    const reg = await registerStudentAccount("scout@iiitg.ac.in", "scoutpass", "scoutpass");
    expect(reg.player?.characterId).toBe("nyx");
    expect(reg.player?.factionId).toBe("cobalt-crest");

    const finished = await completeStudentOnboarding({
      displayName: "Scout Cadet",
      handle: "scout_cadet_27",
      avatarId: "ranger",
      email: "scout@iiitg.ac.in",
    });
    expect(finished.player?.characterId).toBe("nyx");
    expect(finished.player?.characterName).toBe("Character D");
    expect(finished.player?.factionId).toBe("cobalt-crest");
    expect(finished.player?.factionName).toBe("Team 4");

    // Stored Team contradicting assigned character must be rejected
    const contradictory = validatePlayerCharacterTeamAssignment({
      characterId: "kaelen",
      characterName: "Character A",
      factionId: "cobalt-crest",
      factionName: "Team 4",
    });
    expect(contradictory.ok).toBe(false);
    if (!contradictory.ok) {
      expect(contradictory.reason).toBe("contradictory-team");
    }
    expect(() =>
      assertValidPlayerCharacterTeam({
        characterId: "vorn",
        factionId: "ember-forge",
      })
    ).toThrow(/contradicts character/i);
  });

  it("6. rejects missing or invalid organizer/competitor character assignments across auth and profile resolution", async () => {
    expect(() =>
      resolveOrganizerAssignedIdentity({ email: "no_such_student@iiitg.ac.in" })
    ).toThrow(/No organizer character assignment/i);

    expect(() =>
      resolveOrganizerAssignedIdentity(
        { email: "bad_entry@iiitg.ac.in" },
        { emailAssignments: { "bad_entry@iiitg.ac.in": "nonexistent_char" } }
      )
    ).toThrow(/Invalid organizer character assignment/i);

    await expect(
      loginWithCredentials("unprovisioned@iiitg.ac.in", "secret123")
    ).rejects.toThrow(/No organizer character assignment/i);

    const missingCharSnapshot = buildCompetitorSnapshot({
      characterId: undefined,
      characterName: undefined,
      factionId: "ember-forge",
      factionName: "Team 1",
    });
    expect(getOwnerProfile(missingCharSnapshot, false, [], {})).toBeNull();
  });

  it("8. ensures Team Hub catalog and character previews map strictly 1-to-1 across all 4 Teams", () => {
    const teams = getTeamsCatalog();
    expect(teams.map((t) => t.id)).toEqual([
      "ember-forge",
      "astral-weave",
      "verdant-pact",
      "cobalt-crest",
    ]);

    const seenCharacters = new Set<string>();
    for (const team of teams) {
      const preview = getTeamCharacterPreview(team.id);
      expect(preview.profile.factionId).toBe(team.id);
      expect(preview.profile.characterId).toBe(preview.character.id);
      expect(getCharacterIdForTeam(team.id)).toBe(preview.character.id);
      seenCharacters.add(preview.character.id);
    }
    expect(seenCharacters.size).toBe(4);
  });

  it("9 & 10. validates roster consistency, keeps individual/profile Team aligned, and excludes invalid members from Team totals", () => {
    const baselineCheck = validateLeaderboardFixtureConsistency();
    expect(baselineCheck.isConsistent).toBe(true);
    expect(baselineCheck.mappingErrors).toEqual([]);
    expect(baselineCheck.invalidMembers).toEqual([]);
    expect(baselineCheck.mismatches).toEqual([]);
    expect(baselineCheck.duplicateIds).toEqual([]);
    expect(baselineCheck.duplicateHandles).toEqual([]);

    const baselineLb = getLeaderboardsData(UNAUTHENTICATED_SESSION_SNAPSHOT, false);
    expect(
      Object.fromEntries(baselineLb.teamEntries.map((t) => [t.id, t.totalOfficialPoints]))
    ).toEqual({
      "ember-forge": 18420,
      "astral-weave": 14475,
      "verdant-pact": 12700,
      "cobalt-crest": 5860,
    });

    // Inject a rogue mismatched member and confirm validator catches it AND deriveLeaderboardData excludes it from Team totals
    const rogueRoster: LeaderboardRosterMember[] = [
      ...ILLUSTRATIVE_LEADERBOARD_ROSTER,
      {
        id: "stu-rogue",
        handle: "rogue_mismatch",
        displayName: "Rogue Mismatch",
        avatarSrc: "/assets/avatar-adventurer.svg",
        characterId: "kaelen",
        characterName: "Character A",
        factionId: "cobalt-crest",
        officialPoints: 5000,
      },
    ];
    const brokenCheck = validateLeaderboardFixtureConsistency(rogueRoster);
    expect(brokenCheck.isConsistent).toBe(false);
    expect(brokenCheck.invalidMembers.length).toBeGreaterThan(0);

    const lbWithRogue = getLeaderboardsData(UNAUTHENTICATED_SESSION_SNAPSHOT, false, rogueRoster);
    const cobaltTeam = lbWithRogue.teamEntries.find((t) => t.id === "cobalt-crest")!;
    expect(cobaltTeam.totalOfficialPoints).toBe(5860);
    expect(cobaltTeam.allMembers.some((m) => m.id === "stu-rogue")).toBe(false);

    // Public profile & individual entry for Team 4 contender show derived Team 4
    const team4Pub = getPublicProfile(
      "prism_runner",
      UNAUTHENTICATED_SESSION_SNAPSHOT,
      false,
      {}
    )!;
    expect(team4Pub.character?.id).toBe("nyx");
    expect(team4Pub.team?.id).toBe("cobalt-crest");
    expect(team4Pub.team?.name).toBe("Team 4");
  });

  it("11. supports partially empty Teams (0 members) without collapsing or fabricating Team points", () => {
    const twoTeamRoster: LeaderboardRosterMember[] = ILLUSTRATIVE_LEADERBOARD_ROSTER.filter(
      (member) => member.factionId === "ember-forge" || member.factionId === "cobalt-crest"
    );

    const lbData = getLeaderboardsData(UNAUTHENTICATED_SESSION_SNAPSHOT, false, twoTeamRoster);
    expect(lbData.teamEntries).toHaveLength(4);

    const astral = lbData.teamEntries.find((t) => t.id === "astral-weave")!;
    const verdant = lbData.teamEntries.find((t) => t.id === "verdant-pact")!;
    expect(astral.memberCount).toBe(0);
    expect(astral.totalOfficialPoints).toBe(0);
    expect(astral.topContributors).toEqual([]);
    expect(verdant.memberCount).toBe(0);
    expect(verdant.totalOfficialPoints).toBe(0);
    expect(verdant.topContributors).toEqual([]);
  });

  it("12 & 13. preserves guest access rules, college domain validation, and valid dev presets across all 4 Teams", async () => {
    const guestHome = getHomePlayerStanding(UNAUTHENTICATED_SESSION_SNAPSHOT, false);
    expect(guestHome).toEqual({ officialPoints: 0, individualRank: null, team: null });

    await expect(
      loginWithCredentials("outsider@gmail.com", "secret123")
    ).rejects.toThrow(/approved college domain/i);

    for (const preset of Object.values(DEV_PRESETS)) {
      if (preset.snapshot.isAuthenticated && preset.snapshot.player) {
        expect(() =>
          assertValidPlayerCharacterTeam(preset.snapshot.player, { requireAssignment: true })
        ).not.toThrow();
      }
    }
    for (const preset of Object.values(DEV_LEADERBOARD_PRESETS)) {
      if (preset.snapshot.isAuthenticated && preset.snapshot.player) {
        expect(() =>
          assertValidPlayerCharacterTeam(preset.snapshot.player, { requireAssignment: true })
        ).not.toThrow();
      }
    }

    // Team 4 account login checks out cleanly
    const t4Login = await loginWithCredentials("rookie@iiitg.ac.in", "rookie123");
    expect(t4Login.player?.characterId).toBe("nyx");
    expect(t4Login.player?.factionId).toBe("cobalt-crest");
    expect(t4Login.player?.factionName).toBe("Team 4");
  });
});
