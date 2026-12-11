import type { AvatarOption, FantasyCharacterOption } from "@/types/platform";

/** Illustrative avatar presets; final artwork remains replaceable. */
export const MOCK_AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: "vanguard",
    label: "Avatar 1",
    src: "/assets/avatar-adventurer.svg",
  },
  {
    id: "ranger",
    label: "Avatar 2",
    src: "/assets/avatar-ranger.svg",
  },
  {
    id: "scholar",
    label: "Avatar 3",
    src: "/assets/avatar-scholar.svg",
  },
  {
    id: "sentinel",
    label: "Avatar 4",
    src: "/assets/avatar-sentinel.svg",
  },
];

/**
 * Placeholder Yuvaan character options (no faction affiliation attached).
 * Final character roster and artwork remain replaceable.
 */
export const MOCK_CHARACTER_OPTIONS: FantasyCharacterOption[] = [
  {
    id: "kaelen",
    name: "Character A",
    archetype: "Agile Explorer",
    shortDescription:
      "Fast-moving campus trailblazer built for rapid arcade streaks and tight timings.",
    artworkSrc: "/assets/char-runner.svg",
  },
  {
    id: "lyra",
    name: "Character B",
    archetype: "Arcane Tactician",
    shortDescription:
      "Sharp-eyed strategist drawn to hidden campus QR clues and calculated runs.",
    artworkSrc: "/assets/char-weaver.svg",
  },
  {
    id: "vorn",
    name: "Character C",
    archetype: "Steadfast Defender",
    shortDescription:
      "Resilient contender who stays composed under high-pressure arena rounds.",
    artworkSrc: "/assets/char-guard.svg",
  },
  {
    id: "nyx",
    name: "Character D",
    archetype: "Night Seeker",
    shortDescription:
      "Curious wanderer tracking late-night campus quests and new store drops.",
    artworkSrc: "/assets/char-scout.svg",
  },
];

/** Illustrative taken handles used only for frontend handle-availability simulation. */
export const MOCK_TAKEN_HANDLES = [
  "cipher_knight",
  "apex_warden",
  "spark_runner",
  "nova_runner",
  "admin",
  "yuvaan",
] as const;

export const ONBOARDING_FACTION_NOTE =
  "Team assignment is paused pending final Yuvaan team rules. You will join as Team Pending without losing Level 0 progress.";
