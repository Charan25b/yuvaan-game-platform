import { MOCK_CHARACTER_OPTIONS } from "@/mock-data/fixtures/onboarding.fixture";
import type {
  FactionId,
  FactionSummary,
  FantasyCharacterOption,
  TeamHubProfile,
} from "@/types/platform";

/** Illustrative mock teams only — final count, names, and scoring rules are [OPEN DECISION]. */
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
    totalOfficialPoints: 17195,
    rank: 2,
  },
  {
    id: "verdant-pact",
    name: "Team 3",
    motto: "Ranked by combined member Official Points.",
    accentToken: "var(--faction-verdant)",
    crestSrc: "/assets/crest-verdant.svg",
    totalOfficialPoints: 15840,
    rank: 3,
  },
];

export const ILLUSTRATIVE_TEAM_HUB_PROFILES: Record<FactionId, TeamHubProfile> = {
  "ember-forge": {
    factionId: "ember-forge",
    characterId: "kaelen",
    description: "Competes on combined Official Competition Points across all Arena games.",
    playstyleTag: "Provisional Team 1 Identity",
  },
  "astral-weave": {
    factionId: "astral-weave",
    characterId: "lyra",
    description: "Competes on combined Official Competition Points across all Arena games.",
    playstyleTag: "Provisional Team 2 Identity",
  },
  "verdant-pact": {
    factionId: "verdant-pact",
    characterId: "vorn",
    description: "Competes on combined Official Competition Points across all Arena games.",
    playstyleTag: "Provisional Team 3 Identity",
  },
};

export const TEAM_HUB_COPY = {
  eyebrow: "Campus Teams",
  title: "Team Hub",
  subtitle:
    "View team standings, member Official Point contributions, and provisional character pairings.",
  characterPairingNote:
    "Provisional preview only: onboarding character choice does not lock your team ([OPEN DECISION]).",
  scoringDisclaimer:
    "Team totals equal the sum of listed members' Official Points (final team rules [OPEN DECISION]).",
  privacyDisclaimer:
    "Full member rosters require sign-in; private balances and credits never appear here.",
} as const;

export function getTeamHubCharacter(
  factionId: FactionId
): { profile: TeamHubProfile; character: FantasyCharacterOption } {
  const profile = ILLUSTRATIVE_TEAM_HUB_PROFILES[factionId];
  const character =
    MOCK_CHARACTER_OPTIONS.find((item) => item.id === profile.characterId) ??
    MOCK_CHARACTER_OPTIONS[0];
  return { profile, character };
}
