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
 * Organizer-assigned Yuvaan character roster (maps 1-to-1 with Teams via characterTeamMapping.ts).
 * Final character artwork remains replaceable.
 */
export const MOCK_CHARACTER_OPTIONS: FantasyCharacterOption[] = [
  {
    id: "kaelen",
    name: "Character A",
    archetype: "Runner Style",
    shortDescription: "Cosmetic runner identity card (no gameplay stats or bonuses).",
    artworkSrc: "/assets/char-runner.svg",
  },
  {
    id: "lyra",
    name: "Character B",
    archetype: "Seeker Style",
    shortDescription: "Cosmetic seeker identity card (no gameplay stats or bonuses).",
    artworkSrc: "/assets/char-weaver.svg",
  },
  {
    id: "vorn",
    name: "Character C",
    archetype: "Defender Style",
    shortDescription: "Cosmetic defender identity card (no gameplay stats or bonuses).",
    artworkSrc: "/assets/char-guard.svg",
  },
  {
    id: "nyx",
    name: "Character D",
    archetype: "Scout Style",
    shortDescription: "Cosmetic scout identity card (no gameplay stats or bonuses).",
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

export const ONBOARDING_ASSIGNMENT_NOTE =
  "Characters and their derived Teams are assigned by event organizers and cannot be chosen or changed by players.";
