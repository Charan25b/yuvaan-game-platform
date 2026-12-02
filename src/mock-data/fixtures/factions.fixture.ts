import type { FactionSummary } from "@/types/platform";

/** Illustrative mock factions only — final faction count, names, and scoring formula are [OPEN DECISION]. */
export const ILLUSTRATIVE_FACTIONS: FactionSummary[] = [
  {
    id: "ember-forge",
    name: "Ember Forge",
    motto: "Ignite the arena, outlast every round.",
    accentToken: "var(--faction-ember)",
    crestSrc: "/assets/crest-ember.svg",
    totalOfficialPoints: 18420,
    rank: 1,
  },
  {
    id: "astral-weave",
    name: "Astral Weave",
    motto: "Precision in every move across campus.",
    accentToken: "var(--faction-astral)",
    crestSrc: "/assets/crest-astral.svg",
    totalOfficialPoints: 17195,
    rank: 2,
  },
  {
    id: "verdant-pact",
    name: "Verdant Pact",
    motto: "Steady strides win the chronicle.",
    accentToken: "var(--faction-verdant)",
    crestSrc: "/assets/crest-verdant.svg",
    totalOfficialPoints: 15840,
    rank: 3,
  },
];
