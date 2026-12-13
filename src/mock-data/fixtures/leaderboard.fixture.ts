import { formatTeamDisplayName } from "@/lib/format";
import {
  CHARACTER_TEAM_ASSIGNMENTS,
  deriveTeamIdFromCharacterId,
  getCharacterIdForTeam,
  getCharacterTeamMapping,
  validateCharacterTeamMappings,
  validatePlayerCharacterTeamAssignment,
} from "@/mock-data/characterTeamMapping";
import { ILLUSTRATIVE_FACTIONS } from "@/mock-data/fixtures/factions.fixture";
import type {
  CharacterId,
  FactionId,
  LeaderboardRosterMember,
  MyTeamContributionSummary,
  PlayerSessionSnapshot,
  RankedPlayerEntry,
  TeamLeaderboardEntry,
  TeamMemberContribution,
} from "@/types/platform";

export const LEADERBOARDS_PAGE_COPY = {
  eyebrow: "Official Standings",
  title: "Leaderboards",
  subtitle:
    "Ranked strictly by Official Competition Points. Store Points and Showcase scores do not affect rank.",
  topSliceSize: 10,
  tieBreakerNote:
    "Mock ties break alphabetically by handle (official tie-breaker [OPEN DECISION]).",
  teamConsistencyNote:
    "All 4 Teams correspond 1-to-1 with assigned characters; totals sum verified member Official Points directly.",
  publicVisibilityNote:
    "Only competition fields are public; Store Points and private details stay hidden.",
} as const;

function buildRosterEntry(input: {
  id: string;
  handle: string;
  displayName: string;
  avatarSrc: string;
  characterId: CharacterId;
  officialPoints: number;
}): LeaderboardRosterMember {
  const mapping = getCharacterTeamMapping(input.characterId);
  if (!mapping) {
    throw new Error(`Unknown roster characterId "${input.characterId}".`);
  }
  return {
    id: input.id,
    handle: input.handle,
    displayName: input.displayName,
    avatarSrc: input.avatarSrc,
    characterId: mapping.characterId,
    characterName: mapping.characterName,
    factionId: mapping.teamId,
    officialPoints: input.officialPoints,
  };
}

/**
 * 24-player illustrative mock roster across all 4 Teams.
 * Each member's Team (factionId) is derived 1-to-1 from their organizer-assigned characterId:
 *   Team 1 (ember-forge,  kaelen / Character A): 18,420 (8 members)
 *   Team 2 (astral-weave, lyra   / Character B): 14,475 (6 members)
 *   Team 3 (verdant-pact, vorn   / Character C): 12,700 (6 members)
 *   Team 4 (cobalt-crest, nyx    / Character D):  5,860 (4 members)
 */
export const ILLUSTRATIVE_LEADERBOARD_ROSTER: LeaderboardRosterMember[] = [
  buildRosterEntry({
    id: "stu-901",
    handle: "blaze_sovereign",
    displayName: "Player 1",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterId: "kaelen",
    officialPoints: 6740,
  }),
  buildRosterEntry({
    id: "stu-601",
    handle: "apex_warden",
    displayName: "Player 2",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterId: "lyra",
    officialPoints: 4280,
  }),
  buildRosterEntry({
    id: "stu-903",
    handle: "moss_titan",
    displayName: "Player 3",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterId: "vorn",
    officialPoints: 4210,
  }),
  buildRosterEntry({
    id: "stu-904",
    handle: "cinder_lance",
    displayName: "Player 4",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterId: "kaelen",
    officialPoints: 4140,
  }),
  buildRosterEntry({
    id: "stu-905",
    handle: "starlight_mage",
    displayName: "Player 5",
    avatarSrc: "/assets/avatar-scholar.svg",
    characterId: "lyra",
    officialPoints: 3840,
  }),
  buildRosterEntry({
    id: "stu-906",
    handle: "grove_warden",
    displayName: "Player 6",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterId: "vorn",
    officialPoints: 3780,
  }),
  buildRosterEntry({
    id: "stu-907",
    handle: "briar_blade",
    displayName: "Player 7",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterId: "nyx",
    officialPoints: 2960,
  }),
  buildRosterEntry({
    id: "stu-908",
    handle: "orbit_seeker",
    displayName: "Player 8",
    avatarSrc: "/assets/avatar-scholar.svg",
    characterId: "lyra",
    officialPoints: 2920,
  }),
  buildRosterEntry({
    id: "stu-104",
    handle: "spark_runner",
    displayName: "Player 9",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterId: "vorn",
    officialPoints: 1500,
  }),
  buildRosterEntry({
    id: "stu-910",
    handle: "forge_archer",
    displayName: "Player 10",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterId: "kaelen",
    officialPoints: 1480,
  }),
  buildRosterEntry({
    id: "stu-911",
    handle: "comet_drift",
    displayName: "Player 11",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterId: "nyx",
    officialPoints: 1460,
  }),
  buildRosterEntry({
    id: "stu-912",
    handle: "ash_tactician",
    displayName: "Player 12",
    avatarSrc: "/assets/avatar-scholar.svg",
    characterId: "kaelen",
    officialPoints: 1440,
  }),
  buildRosterEntry({
    id: "stu-913",
    handle: "thorn_sage",
    displayName: "Player 13",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterId: "vorn",
    officialPoints: 1420,
  }),
  buildRosterEntry({
    id: "stu-914",
    handle: "nebula_scribe",
    displayName: "Player 14",
    avatarSrc: "/assets/avatar-scholar.svg",
    characterId: "lyra",
    officialPoints: 1380,
  }),
  buildRosterEntry({
    id: "stu-915",
    handle: "ember_valkyrie",
    displayName: "Player 15",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterId: "kaelen",
    officialPoints: 1360,
  }),
  buildRosterEntry({
    id: "stu-916",
    handle: "fern_strider",
    displayName: "Player 16",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterId: "vorn",
    officialPoints: 1350,
  }),
  buildRosterEntry({
    id: "stu-917",
    handle: "prism_runner",
    displayName: "Player 17",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterId: "nyx",
    officialPoints: 1260,
  }),
  buildRosterEntry({
    id: "stu-103",
    handle: "cipher_knight",
    displayName: "Player 18",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterId: "kaelen",
    officialPoints: 1120,
  }),
  buildRosterEntry({
    id: "stu-919",
    handle: "pyre_runner",
    displayName: "Player 19",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterId: "kaelen",
    officialPoints: 1090,
  }),
  buildRosterEntry({
    id: "stu-920",
    handle: "lunar_glide",
    displayName: "Player 20",
    avatarSrc: "/assets/avatar-scholar.svg",
    characterId: "lyra",
    officialPoints: 1055,
  }),
  buildRosterEntry({
    id: "stu-921",
    handle: "spark_mason",
    displayName: "Player 21",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterId: "kaelen",
    officialPoints: 1050,
  }),
  buildRosterEntry({
    id: "stu-922",
    handle: "echo_weaver",
    displayName: "Player 22",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterId: "lyra",
    officialPoints: 1000,
  }),
  buildRosterEntry({
    id: "stu-923",
    handle: "moss_runner",
    displayName: "Player 23",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterId: "vorn",
    officialPoints: 440,
  }),
  buildRosterEntry({
    id: "stu-204",
    handle: "trail_rookie",
    displayName: "Player 24",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterId: "nyx",
    officialPoints: 180,
  }),
];

function compareByOfficialScore(
  a: Pick<LeaderboardRosterMember, "officialPoints" | "handle">,
  b: Pick<LeaderboardRosterMember, "officialPoints" | "handle">,
): number {
  return b.officialPoints - a.officialPoints || a.handle.localeCompare(b.handle);
}

/**
 * Merges the logged-in mock player cleanly by stable `id` or lowercase `handle`
 * while deriving Team membership strictly from verified character assignment.
 */
export function buildMergedLeaderboardRoster(
  snapshot: PlayerSessionSnapshot,
  roster: readonly LeaderboardRosterMember[] = ILLUSTRATIVE_LEADERBOARD_ROSTER,
): LeaderboardRosterMember[] {
  const baseRoster: LeaderboardRosterMember[] = roster.map((member) => {
    const check = validatePlayerCharacterTeamAssignment(member, {
      requireAssignment: true,
    });
    return {
      ...member,
      characterName: check.ok ? (member.characterName ?? check.assignment.characterName) : member.characterName,
      factionId: check.ok ? check.assignment.teamId : null,
      isCurrentUser: false,
    };
  });

  if (!snapshot.isAuthenticated || !snapshot.player) {
    return baseRoster;
  }

  const activePlayer = snapshot.player;
  const activeHandle = activePlayer.handle.trim().toLowerCase();
  const playerValidation = validatePlayerCharacterTeamAssignment(activePlayer, {
    requireAssignment: true,
  });

  const mergedEntry: LeaderboardRosterMember = {
    id: activePlayer.id,
    handle: activePlayer.handle,
    displayName: activePlayer.displayName,
    avatarSrc: activePlayer.avatarSrc,
    characterId: playerValidation.ok
      ? playerValidation.assignment.characterId
      : (activePlayer.characterId ?? ""),
    characterName: playerValidation.ok
      ? (activePlayer.characterName ?? playerValidation.assignment.characterName)
      : activePlayer.characterName,
    factionId: playerValidation.ok ? playerValidation.assignment.teamId : null,
    officialPoints: snapshot.balances.officialPoints,
    isCurrentUser: true,
  };

  const matchIndex = baseRoster.findIndex(
    (entry) =>
      entry.id === activePlayer.id ||
      entry.handle.trim().toLowerCase() === activeHandle,
  );

  if (matchIndex >= 0) {
    baseRoster[matchIndex] = mergedEntry;
  } else {
    baseRoster.push(mergedEntry);
  }

  return baseRoster;
}

export interface DerivedLeaderboardData {
  individualEntries: RankedPlayerEntry[];
  currentUserStanding: {
    entry: RankedPlayerEntry | null;
    isOutsideTopSlice: boolean;
  } | null;
  teamEntries: TeamLeaderboardEntry[];
  myTeamBreakdown: MyTeamContributionSummary | null;
}

export function deriveLeaderboardData(
  snapshot: PlayerSessionSnapshot,
  isLeaderboardEmpty: boolean,
  roster: readonly LeaderboardRosterMember[] = ILLUSTRATIVE_LEADERBOARD_ROSTER,
): DerivedLeaderboardData {
  if (isLeaderboardEmpty) {
    return {
      individualEntries: [],
      currentUserStanding: null,
      teamEntries: [],
      myTeamBreakdown: null,
    };
  }

  const teamLookup = new Map(ILLUSTRATIVE_FACTIONS.map((team) => [team.id, team]));
  const mergedRoster = buildMergedLeaderboardRoster(snapshot, roster);

  const rankedIndividuals = mergedRoster
    .filter((member) => member.officialPoints > 0)
    .sort(compareByOfficialScore)
    .map((member, index): RankedPlayerEntry => {
      const derivedTeamId = deriveTeamIdFromCharacterId(member.characterId);
      const validTeamId =
        member.factionId && derivedTeamId === member.factionId
          ? derivedTeamId
          : null;
      const team = validTeamId ? teamLookup.get(validTeamId) ?? null : null;
      return {
        ...member,
        factionId: validTeamId,
        rank: index + 1,
        teamName: team ? formatTeamDisplayName(team.name) : "Unassigned",
        teamCrestSrc: team?.crestSrc ?? null,
      };
    });

  const currentUserEntry =
    rankedIndividuals.find((entry) => entry.isCurrentUser) ?? null;
  const currentUserStanding =
    snapshot.isAuthenticated && snapshot.player
      ? {
          entry: currentUserEntry,
          isOutsideTopSlice:
            currentUserEntry === null ||
            currentUserEntry.rank > LEADERBOARDS_PAGE_COPY.topSliceSize,
        }
      : null;

  const activePlayerTeamId =
    snapshot.isAuthenticated && snapshot.player
      ? (() => {
          const check = validatePlayerCharacterTeamAssignment(snapshot.player, {
            requireAssignment: true,
          });
          return check.ok ? check.assignment.teamId : null;
        })()
      : null;

  const unsortedTeams = ILLUSTRATIVE_FACTIONS.map((faction) => {
    const expectedCharacterId = getCharacterIdForTeam(faction.id);
    const membersSorted = mergedRoster
      .filter(
        (member) =>
          member.factionId === faction.id &&
          Boolean(expectedCharacterId) &&
          member.characterId === expectedCharacterId,
      )
      .sort(compareByOfficialScore);

    const derivedTotal = membersSorted.reduce(
      (sum, member) => sum + member.officialPoints,
      0,
    );

    const allMembers: TeamMemberContribution[] = membersSorted.map((member, idx) => ({
      ...member,
      teamRank: idx + 1,
      contributionPercent:
        derivedTotal > 0
          ? Math.round((member.officialPoints / derivedTotal) * 1000) / 10
          : 0,
    }));

    return {
      id: faction.id,
      name: faction.name,
      motto: faction.motto,
      accentToken: faction.accentToken,
      crestSrc: faction.crestSrc,
      rank: faction.rank,
      totalOfficialPoints: derivedTotal,
      memberCount: allMembers.length,
      isCurrentUserTeam:
        activePlayerTeamId !== null && activePlayerTeamId === faction.id,
      topContributors: allMembers.slice(0, 3),
      allMembers,
    };
  });

  const teamEntries: TeamLeaderboardEntry[] = unsortedTeams
    .sort(
      (a, b) =>
        b.totalOfficialPoints - a.totalOfficialPoints ||
        a.name.localeCompare(b.name),
    )
    .map((team, idx) => ({
      ...team,
      rank: idx + 1,
    }));

  let myTeamBreakdown: MyTeamContributionSummary | null = null;
  if (activePlayerTeamId) {
    const playerTeam = teamEntries.find((team) => team.id === activePlayerTeamId);
    if (playerTeam) {
      const currentUserContribution =
        playerTeam.allMembers.find((member) => member.isCurrentUser) ?? null;
      myTeamBreakdown = {
        team: playerTeam,
        currentUserContribution,
      };
    }
  }

  return {
    individualEntries: rankedIndividuals,
    currentUserStanding,
    teamEntries,
    myTeamBreakdown,
  };
}

/**
 * Consistency check verifying the 4x4 character-to-Team bijection,
 * every roster member's assignment validity, unique IDs/handles, and exact Team sums.
 */
export function validateLeaderboardFixtureConsistency(
  roster: readonly LeaderboardRosterMember[] = ILLUSTRATIVE_LEADERBOARD_ROSTER,
): {
  isConsistent: boolean;
  mappingErrors: string[];
  invalidMembers: Array<{ id: string; handle: string; reason: string }>;
  mismatches: Array<{
    factionId: FactionId;
    expectedTotal: number;
    memberSum: number;
  }>;
  duplicateIds: string[];
  duplicateHandles: string[];
} {
  const mappingCheck = validateCharacterTeamMappings(
    CHARACTER_TEAM_ASSIGNMENTS.map((entry) => ({
      characterId: entry.characterId,
      teamId: entry.teamId,
    })),
  );
  const mappingErrors = mappingCheck.valid ? [] : mappingCheck.errors;

  const seenIds = new Set<string>();
  const seenHandles = new Set<string>();
  const duplicateIds: string[] = [];
  const duplicateHandles: string[] = [];
  const invalidMembers: Array<{ id: string; handle: string; reason: string }> = [];

  for (const member of roster) {
    if (seenIds.has(member.id)) {
      duplicateIds.push(member.id);
    }
    seenIds.add(member.id);

    const normalizedHandle = member.handle.trim().toLowerCase();
    if (seenHandles.has(normalizedHandle)) {
      duplicateHandles.push(member.handle);
    }
    seenHandles.add(normalizedHandle);

    const assignmentCheck = validatePlayerCharacterTeamAssignment(member, {
      requireAssignment: true,
    });
    if (!assignmentCheck.ok) {
      invalidMembers.push({
        id: member.id,
        handle: member.handle,
        reason: assignmentCheck.message,
      });
    }
  }

  const mismatches = ILLUSTRATIVE_FACTIONS.map((faction) => {
    const expectedChar = getCharacterIdForTeam(faction.id);
    const memberSum = roster
      .filter(
        (member) =>
          member.factionId === faction.id && member.characterId === expectedChar,
      )
      .reduce((sum, member) => sum + member.officialPoints, 0);

    return {
      factionId: faction.id,
      expectedTotal: faction.totalOfficialPoints,
      memberSum,
    };
  }).filter((item) => item.expectedTotal !== item.memberSum);

  return {
    isConsistent:
      mappingErrors.length === 0 &&
      invalidMembers.length === 0 &&
      mismatches.length === 0 &&
      duplicateIds.length === 0 &&
      duplicateHandles.length === 0,
    mappingErrors,
    invalidMembers,
    mismatches,
    duplicateIds,
    duplicateHandles,
  };
}
