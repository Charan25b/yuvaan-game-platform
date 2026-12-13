import {
  getCharacterIdForTeam,
  validateCharacterTeamMappings,
} from "@/mock-data/characterTeamMapping";
import { MOCK_CHARACTER_OPTIONS } from "@/mock-data/fixtures/onboarding.fixture";
import type {
  CharacterId,
  FactionId,
  FactionSummary,
  FantasyCharacterOption,
  TeamHubProfile,
} from "@/types/platform";

/**
 * Authoritative 4 Teams in Yuvaan 2027.
 * Each Team maps 1-to-1 with one organizer-assigned character; totals equal sum of member Official Points.
 */
export const ILLUSTRATIVE_FACTIONS: FactionSummary[] = [
  {
    id: "ember-forge",
    name: "Team 1",
    motto: "Ranked by combined member Official Points.",
    accentToken: "var(--faction-ember)",
    crestSrc: "/assets/crest-ember.svg",
    totalOfficialPoints: 18420,
    rank: 1,
  },
  {
    id: "astral-weave",
    name: "Team 2",
    motto: "Ranked by combined member Official Points.",
    accentToken: "var(--faction-astral)",
    crestSrc: "/assets/crest-astral.svg",
    totalOfficialPoints: 14475,
    rank: 2,
  },
  {
    id: "verdant-pact",
    name: "Team 3",
    motto: "Ranked by combined member Official Points.",
    accentToken: "var(--faction-verdant)",
    crestSrc: "/assets/crest-verdant.svg",
    totalOfficialPoints: 12700,
    rank: 3,
  },
  {
    id: "cobalt-crest",
    name: "Team 4",
    motto: "Ranked by combined member Official Points.",
    accentToken: "var(--faction-cobalt)",
    crestSrc: "/assets/crest-cobalt.svg",
    totalOfficialPoints: 5860,
    rank: 4,
  },
];

function resolveMappedCharacterId(factionId: FactionId): CharacterId {
  const charId = getCharacterIdForTeam(factionId);
  if (!charId) {
    throw new Error(`Missing 1-to-1 character mapping for Team "${factionId}".`);
  }
  return charId;
}

export const ILLUSTRATIVE_TEAM_HUB_PROFILES: Record<FactionId, TeamHubProfile> = {
  "ember-forge": {
    factionId: "ember-forge",
    characterId: resolveMappedCharacterId("ember-forge"),
    description: "Competes on combined Official Competition Points across all Arena games.",
    playstyleTag: "Team 1 · Character A",
  },
  "astral-weave": {
    factionId: "astral-weave",
    characterId: resolveMappedCharacterId("astral-weave"),
    description: "Competes on combined Official Competition Points across all Arena games.",
    playstyleTag: "Team 2 · Character B",
  },
  "verdant-pact": {
    factionId: "verdant-pact",
    characterId: resolveMappedCharacterId("verdant-pact"),
    description: "Competes on combined Official Competition Points across all Arena games.",
    playstyleTag: "Team 3 · Character C",
  },
  "cobalt-crest": {
    factionId: "cobalt-crest",
    characterId: resolveMappedCharacterId("cobalt-crest"),
    description: "Competes on combined Official Competition Points across all Arena games.",
    playstyleTag: "Team 4 · Character D",
  },
};

export const TEAM_HUB_COPY = {
  eyebrow: "Campus Teams",
  title: "Team Hub",
  subtitle:
    "View Team standings, member Official Point contributions, and each Team's organizer-assigned character.",
  characterPairingNote:
    "Confirmed rule: each character maps 1-to-1 to one Team; organizers assign characters and Teams cannot be changed.",
  scoringDisclaimer:
    "Team totals equal the sum of listed members' Official Points (final team rules [OPEN DECISION]).",
  privacyDisclaimer:
    "Full member rosters require sign-in; private balances and credits never appear here.",
} as const;

export function getTeamHubCharacter(
  factionId: FactionId,
): { profile: TeamHubProfile; character: FantasyCharacterOption } {
  const profile = ILLUSTRATIVE_TEAM_HUB_PROFILES[factionId];
  const expectedCharacterId = resolveMappedCharacterId(factionId);
  const mappingCheck = validateCharacterTeamMappings(
    Object.values(ILLUSTRATIVE_TEAM_HUB_PROFILES).map((p) => ({
      characterId: p.characterId,
      teamId: p.factionId,
    })),
  );
  if (!mappingCheck.valid) {
    throw new Error(mappingCheck.errors.join(" "));
  }
  const character = MOCK_CHARACTER_OPTIONS.find(
    (item) => item.id === expectedCharacterId,
  );
  if (!character) {
    throw new Error(`Missing character definition for "${expectedCharacterId}".`);
  }
  return { profile, character };
}
