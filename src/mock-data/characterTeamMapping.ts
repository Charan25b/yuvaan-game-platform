import type { CharacterId, FactionId } from "@/types/platform";

export interface CharacterTeamMappingEntry {
  readonly characterId: CharacterId;
  readonly characterName: string;
  readonly teamId: FactionId;
  readonly teamName: string;
}

/**
 * Authoritative 1-to-1 character-to-Team bijection for Yuvaan 2027.
 * Organizers/platform data assign a student's character; Team is always derived from it.
 */
export const CHARACTER_TEAM_ASSIGNMENTS: readonly CharacterTeamMappingEntry[] =
  Object.freeze([
    Object.freeze({
      characterId: "kaelen",
      characterName: "Character A",
      teamId: "ember-forge",
      teamName: "Team 1",
    }),
    Object.freeze({
      characterId: "lyra",
      characterName: "Character B",
      teamId: "astral-weave",
      teamName: "Team 2",
    }),
    Object.freeze({
      characterId: "vorn",
      characterName: "Character C",
      teamId: "verdant-pact",
      teamName: "Team 3",
    }),
    Object.freeze({
      characterId: "nyx",
      characterName: "Character D",
      teamId: "cobalt-crest",
      teamName: "Team 4",
    }),
  ]);

export const VALID_CHARACTER_IDS: ReadonlySet<string> = new Set(
  CHARACTER_TEAM_ASSIGNMENTS.map((entry) => entry.characterId),
);

export const VALID_TEAM_IDS: ReadonlySet<string> = new Set(
  CHARACTER_TEAM_ASSIGNMENTS.map((entry) => entry.teamId),
);

const BY_CHARACTER_ID = new Map<CharacterId, CharacterTeamMappingEntry>(
  CHARACTER_TEAM_ASSIGNMENTS.map((entry) => [entry.characterId, entry]),
);

const BY_TEAM_ID = new Map<FactionId, CharacterTeamMappingEntry>(
  CHARACTER_TEAM_ASSIGNMENTS.map((entry) => [entry.teamId, entry]),
);

export type MappingTableValidationResult =
  | { valid: true }
  | { valid: false; errors: string[] };

/**
 * Validates that a character-to-Team table defines an exact 1-to-1 bijection
 * with zero unknown IDs, duplicate characters, or multiple characters per Team.
 */
export function validateCharacterTeamMappings(
  mappings: ReadonlyArray<{ characterId: string; teamId: string }>,
  validCharacterIds: ReadonlySet<string> = VALID_CHARACTER_IDS,
  validTeamIds: ReadonlySet<string> = VALID_TEAM_IDS,
): MappingTableValidationResult {
  const errors: string[] = [];
  const seenCharacters = new Set<string>();
  const seenTeams = new Set<string>();

  for (const entry of mappings) {
    const cleanChar = entry.characterId.trim();
    const cleanTeam = entry.teamId.trim();

    if (!validCharacterIds.has(cleanChar)) {
      errors.push(`Unknown character ID "${entry.characterId}".`);
    }
    if (!validTeamIds.has(cleanTeam)) {
      errors.push(`Unknown Team ID "${entry.teamId}".`);
    }
    if (seenCharacters.has(cleanChar)) {
      errors.push(`Duplicate character-to-Team mapping for character "${entry.characterId}".`);
    }
    seenCharacters.add(cleanChar);

    if (seenTeams.has(cleanTeam)) {
      errors.push(`Multiple characters mapped to Team "${entry.teamId}".`);
    }
    seenTeams.add(cleanTeam);
  }

  for (const charId of validCharacterIds) {
    if (!seenCharacters.has(charId)) {
      errors.push(`Missing Team mapping for character "${charId}".`);
    }
  }
  for (const teamId of validTeamIds) {
    if (!seenTeams.has(teamId)) {
      errors.push(`Missing character mapping for Team "${teamId}".`);
    }
  }

  return errors.length === 0 ? { valid: true } : { valid: false, errors };
}

export function isValidCharacterId(value: unknown): value is CharacterId {
  return typeof value === "string" && VALID_CHARACTER_IDS.has(value.trim());
}

export function isValidTeamId(value: unknown): value is FactionId {
  return typeof value === "string" && VALID_TEAM_IDS.has(value.trim());
}

export function getCharacterTeamMapping(
  characterId: string,
): CharacterTeamMappingEntry | null {
  const clean = characterId.trim();
  if (!isValidCharacterId(clean)) {
    return null;
  }
  return BY_CHARACTER_ID.get(clean) ?? null;
}

export function deriveTeamIdFromCharacterId(
  characterId: string,
): FactionId | null {
  return getCharacterTeamMapping(characterId)?.teamId ?? null;
}

export function deriveTeamNameFromCharacterId(
  characterId: string,
): string | null {
  return getCharacterTeamMapping(characterId)?.teamName ?? null;
}

export function getCharacterIdForTeam(teamId: string): CharacterId | null {
  const clean = teamId.trim();
  if (!isValidTeamId(clean)) {
    return null;
  }
  return BY_TEAM_ID.get(clean)?.characterId ?? null;
}

export type PlayerAssignmentFailureReason =
  | "missing-character"
  | "unknown-character"
  | "missing-team"
  | "unknown-team"
  | "contradictory-team"
  | "contradictory-character-label"
  | "contradictory-team-label";

export type PlayerAssignmentValidationResult =
  | {
      ok: true;
      assignment: CharacterTeamMappingEntry;
    }
  | {
      ok: false;
      reason: PlayerAssignmentFailureReason;
      message: string;
    };

export interface PlayerAssignmentValidationInput {
  characterId?: string | null;
  characterName?: string | null;
  factionId?: string | null;
  factionName?: string | null;
}

export interface PlayerAssignmentValidationOptions {
  /** Rejects missing character/Team when true (required for registered competitors). */
  requireAssignment?: boolean;
  /** Rejects omitted or null stored factionId even when characterId is present. */
  requireExplicitMatchingTeam?: boolean;
}

/**
 * Validates a player's character and Team assignment against the canonical bijection.
 * Rejects unknown character/Team IDs, missing assignments (when required), and any
 * stored Team contradicting the player's assigned character.
 */
export function validatePlayerCharacterTeamAssignment(
  player: PlayerAssignmentValidationInput | null | undefined,
  options: PlayerAssignmentValidationOptions = {},
): PlayerAssignmentValidationResult {
  const requireAssignment = options.requireAssignment ?? true;
  const requireExplicitMatchingTeam = options.requireExplicitMatchingTeam ?? true;

  if (!player) {
    return {
      ok: false,
      reason: "missing-character",
      message: "Player record is missing character and Team assignment.",
    };
  }

  const rawCharId =
    typeof player.characterId === "string" ? player.characterId.trim() : "";

  if (!rawCharId) {
    if (player.factionId !== null && player.factionId !== undefined) {
      return {
        ok: false,
        reason: "missing-character",
        message: "Player has a Team ID without a valid character assignment.",
      };
    }
    if (requireAssignment) {
      return {
        ok: false,
        reason: "missing-character",
        message:
          "Registered competitor account is missing an organizer character assignment.",
      };
    }
    return {
      ok: false,
      reason: "missing-character",
      message: "Player character assignment is missing.",
    };
  }

  if (!isValidCharacterId(rawCharId)) {
    return {
      ok: false,
      reason: "unknown-character",
      message: `Unknown character ID "${player.characterId}".`,
    };
  }

  const expected = BY_CHARACTER_ID.get(rawCharId)!;

  // Reject missing/contradictory character names (must match canonical name or extended prefix)
  if (typeof player.characterName === "string" && player.characterName.trim()) {
    const cleanCharName = player.characterName.trim().toLowerCase();
    const expectedCharLower = expected.characterName.toLowerCase();
    if (
      cleanCharName !== expectedCharLower &&
      !cleanCharName.startsWith(`${expectedCharLower} `)
    ) {
      return {
        ok: false,
        reason: "contradictory-character-label",
        message: `Character label "${player.characterName}" contradicts character ID "${rawCharId}".`,
      };
    }
  }

  if (player.factionId === null || player.factionId === undefined) {
    if (requireAssignment || requireExplicitMatchingTeam) {
      return {
        ok: false,
        reason: "missing-team",
        message: `Team ID is missing for character "${rawCharId}" (expected "${expected.teamId}").`,
      };
    }
    return { ok: true, assignment: expected };
  }

  if (typeof player.factionId !== "string" || !isValidTeamId(player.factionId)) {
    return {
      ok: false,
      reason: "unknown-team",
      message: `Unknown Team ID "${String(player.factionId)}".`,
    };
  }

  if (player.factionId.trim() !== expected.teamId) {
    return {
      ok: false,
      reason: "contradictory-team",
      message: `Stored Team "${player.factionId}" contradicts character "${rawCharId}" (expected "${expected.teamId}").`,
    };
  }

  if (typeof player.factionName === "string" && player.factionName.trim()) {
    const cleanTeamName = player.factionName.trim().toLowerCase();
    const expectedTeamLower = expected.teamName.toLowerCase();
    if (
      cleanTeamName === "team pending" ||
      (cleanTeamName !== expectedTeamLower &&
        !cleanTeamName.startsWith(`${expectedTeamLower} `))
    ) {
      return {
        ok: false,
        reason: "contradictory-team-label",
        message: `Stored Team label "${player.factionName}" contradicts assigned Team "${expected.teamName}".`,
      };
    }
  }

  return { ok: true, assignment: expected };
}

/**
 * Throws an explicit Error if the player's character/Team assignment fails validation.
 */
export function assertValidPlayerCharacterTeam(
  player: PlayerAssignmentValidationInput | null | undefined,
  options: PlayerAssignmentValidationOptions = {},
): CharacterTeamMappingEntry {
  const result = validatePlayerCharacterTeamAssignment(player, options);
  if (!result.ok) {
    throw new Error(result.message);
  }
  return result.assignment;
}
