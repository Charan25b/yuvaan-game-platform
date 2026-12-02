import type { AvatarOption, FantasyCharacterOption } from "@/types/platform";

/** Illustrative avatar presets; final artwork remains replaceable. */
export const MOCK_AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: "vanguard",
    label: "Vanguard",
    src: "/assets/avatar-adventurer.svg",
  },
  {
    id: "ranger",
    label: "Ranger",
    src: "/assets/avatar-ranger.svg",
  },
  {
    id: "scholar",
    label: "Scholar",
    src: "/assets/avatar-scholar.svg",
  },
  {
    id: "sentinel",
    label: "Sentinel",
    src: "/assets/avatar-sentinel.svg",
  },
];

/**
 * Original Yuvaan fantasy character placeholders (no faction affiliation attached).
 * Final character roster and artwork remain replaceable.
 */
export const MOCK_CHARACTER_OPTIONS: FantasyCharacterOption[] = [
  {
    id: "kaelen",
    name: "Kaelen, Gate Runner",
    archetype: "Agile Explorer",
    shortDescription:
      "Fast-moving campus trailblazer built for rapid arcade streaks and tight timings.",
    artworkSrc: "/assets/char-runner.svg",
  },
  {
    id: "lyra",
    name: "Lyra, Rune Weaver",
    archetype: "Arcane Tactician",
    shortDescription:
      "Sharp-eyed strategist drawn to hidden campus QR clues and calculated runs.",
    artworkSrc: "/assets/char-weaver.svg",
  },
  {
    id: "vorn",
    name: "Vorn, Citadel Guard",
    archetype: "Steadfast Defender",
    shortDescription:
      "Resilient contender who stays composed under high-pressure arena rounds.",
    artworkSrc: "/assets/char-guard.svg",
  },
  {
    id: "nyx",
    name: "Nyx, Rift Scout",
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
  "novice_iiitg",
  "admin",
  "yuvaan",
] as const;

export const ONBOARDING_FACTION_NOTE =
  "Faction selection is paused pending final Yuvaan faction rules. You will join as Faction Pending without losing Level 0 progress.";
