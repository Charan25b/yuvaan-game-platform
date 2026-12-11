import { MOCK_CHARACTER_OPTIONS } from "@/mock-data/fixtures/onboarding.fixture";
import type {
  FactionId,
  FactionSummary,
  FantasyCharacterOption,
  TeamHubProfile,
} from "@/types/platform";

/** Illustrative mock factions only — final faction count, names, and scoring formula are [OPEN DECISION]. */
export const ILLUSTRATIVE_FACTIONS: FactionSummary[] = [
  {
    id: "ember-forge",
    name: "Team 1",
    motto: "Fast-tempo contenders focused on consistency across every arena round.",
    accentToken: "var(--faction-ember)",
    crestSrc: "/assets/crest-ember.svg",
    totalOfficialPoints: 18420,
    rank: 1,
  },
  {
    id: "astral-weave",
    name: "Team 2",
    motto: "Precision in every move across campus quests and challenges.",
    accentToken: "var(--faction-astral)",
    crestSrc: "/assets/crest-astral.svg",
    totalOfficialPoints: 17195,
    rank: 2,
  },
  {
    id: "verdant-pact",
    name: "Team 3",
    motto: "Steady strides across mini-games and campus quest progression.",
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
    description:
      "Fast-tempo campus contenders driven by relentless arcade runs and quick reaction streaks across every mini-game.",
    playstyleTag: "High-Tempo Contenders (Illustrative)",
  },
  "astral-weave": {
    factionId: "astral-weave",
    characterId: "lyra",
    description:
      "Calculated campus explorers balancing early QR unlocks with disciplined precision across global score caps.",
    playstyleTag: "Strategic Quest Seekers (Illustrative)",
  },
  "verdant-pact": {
    factionId: "verdant-pact",
    characterId: "vorn",
    description:
      "Steady all-rounders building collective standing step by step through consistent credited runs.",
    playstyleTag: "Steadfast Builders (Illustrative)",
  },
};

export const TEAM_HUB_COPY = {
  eyebrow: "Campus Teams",
  title: "Team Hub",
  subtitle:
    "Explore Yuvaan teams, provisional character pairings, combined Official Competition Points, and team-member contributions.",
  characterPairingNote:
    "Illustrative & provisional pairing only: selecting a character during onboarding does not permanently lock or assign your final team ([OPEN DECISION]).",
  scoringDisclaimer:
    "Team totals sum listed members' Official Competition Points directly (zero multipliers or weighting applied). Final team rules, scoring formulas, and assignment mechanics remain [OPEN DECISION].",
  privacyDisclaimer:
    "Complete member rosters require sign-in; private balances, Game Credits, and account details never appear here.",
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
