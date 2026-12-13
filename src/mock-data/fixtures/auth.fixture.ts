import type { CharacterId } from "@/types/platform";

/**
 * Illustrative mock authentication and organizer character-assignment configuration.
 * Organizers control character assignment; Teams are derived strictly 1-to-1 from characters.
 */
export const MOCK_AUTH_CONFIG = {
  approvedDomains: ["iiitg.ac.in"],
  emailPlaceholder: "student@iiitg.ac.in",
  domainHint:
    "Provisioned @iiitg.ac.in accounts: student@ (Team 1), novice@ (Team 2), spark@ (Team 3), scout@ (Team 4), player18@ (Team 1).",
  authMethodNote: "Mock login — character assignment is controlled by organizers.",
  demoReturningEmail: "player18@iiitg.ac.in",
} as const;

/**
 * Explicit organizer-controlled character assignments keyed by student email (lowercase).
 * Never derived from email hashes, display names, or randomness.
 */
export const ORGANIZER_EMAIL_CHARACTER_ASSIGNMENTS: Readonly<
  Record<string, CharacterId>
> = Object.freeze({
  "student@iiitg.ac.in": "kaelen",
  "player18@iiitg.ac.in": "kaelen",
  "team1@iiitg.ac.in": "kaelen",
  "novice@iiitg.ac.in": "lyra",
  "explorer@iiitg.ac.in": "lyra",
  "team2@iiitg.ac.in": "lyra",
  "spark@iiitg.ac.in": "vorn",
  "runner@iiitg.ac.in": "vorn",
  "team3@iiitg.ac.in": "vorn",
  "scout@iiitg.ac.in": "nyx",
  "rookie@iiitg.ac.in": "nyx",
  "fresh_cadet@iiitg.ac.in": "nyx",
  "team4@iiitg.ac.in": "nyx",
});

/**
 * Organizer-controlled character assignments keyed by pre-provisioned student ID.
 */
export const ORGANIZER_STUDENT_ID_CHARACTER_ASSIGNMENTS: Readonly<
  Record<string, CharacterId>
> = Object.freeze({
  "stu-000": "lyra",
  "stu-001": "nyx",
  "stu-077": "lyra",
  "stu-099": "nyx",
  "stu-103": "kaelen",
  "stu-104": "vorn",
  "stu-204": "nyx",
  "stu-601": "lyra",
  "stu-901": "kaelen",
});
