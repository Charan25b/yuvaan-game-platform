import { formatTeamDisplayName } from "@/lib/format";
import { ILLUSTRATIVE_FACTIONS } from "@/mock-data/fixtures/factions.fixture";
import type {
  FactionId,
  LeaderboardRosterMember,
  MyTeamContributionSummary,
  PlayerSessionSnapshot,
  RankedPlayerEntry,
  TeamLeaderboardEntry,
  TeamMemberContribution,
} from "@/types/platform";

export const LEADERBOARDS_PAGE_COPY = {
  eyebrow: "Official Competition Standings",
  title: "Leaderboards",
  subtitle:
    "Rankings are determined strictly by Official Competition Points. Redeemable Game Points and Decorative / Showcase Scores never count toward standings.",
  topSliceSize: 10,
  tieBreakerNote:
    "Mock tie-breaking uses alphabetical handle order as a deterministic placeholder. Official competition tie-breaking and team normalization formulas remain [OPEN DECISION].",
  teamConsistencyNote:
    "Illustrative statistics: Team totals equal the direct sum of their listed members' Official Competition Points (zero multipliers or weighting applied).",
  publicVisibilityNote:
    "Only public competition identity fields appear here; Redeemable Game Points and account details remain private.",
} as const;

/**
 * 24-player illustrative mock roster across all 3 teams.
 * Member Official Competition Points sum 1:1 to ILLUSTRATIVE_FACTIONS totals:
 *   Team 1 (ember-forge):  18,420 (8 members)
 *   Team 2 (astral-weave): 17,195 (8 members)
 *   Team 3 (verdant-pact): 15,840 (8 members)
 * Preset players (@apex_warden #2, @spark_runner #9, @cipher_knight #18, @trail_rookie #24)
 * preserve their exact identities and scores without duplication.
 */
export const ILLUSTRATIVE_LEADERBOARD_ROSTER: LeaderboardRosterMember[] = [
  {
    id: "stu-901",
    handle: "blaze_sovereign",
    displayName: "Player 1",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterName: "Character A",
    factionId: "ember-forge",
    officialPoints: 6740,
  },
  {
    id: "stu-601",
    handle: "apex_warden",
    displayName: "Player 2",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterName: "Character B",
    factionId: "astral-weave",
    officialPoints: 4280,
  },
  {
    id: "stu-903",
    handle: "moss_titan",
    displayName: "Player 3",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterName: "Character C",
    factionId: "verdant-pact",
    officialPoints: 4210,
  },
  {
    id: "stu-904",
    handle: "cinder_lance",
    displayName: "Player 4",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterName: "Character A",
    factionId: "ember-forge",
    officialPoints: 4140,
  },
  {
    id: "stu-905",
    handle: "starlight_mage",
    displayName: "Player 5",
    avatarSrc: "/assets/avatar-scholar.svg",
    characterName: "Character B",
    factionId: "astral-weave",
    officialPoints: 3840,
  },
  {
    id: "stu-906",
    handle: "grove_warden",
    displayName: "Player 6",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterName: "Character C",
    factionId: "verdant-pact",
    officialPoints: 3780,
  },
  {
    id: "stu-907",
    handle: "briar_blade",
    displayName: "Player 7",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterName: "Character D",
    factionId: "verdant-pact",
    officialPoints: 2960,
  },
  {
    id: "stu-908",
    handle: "orbit_seeker",
    displayName: "Player 8",
    avatarSrc: "/assets/avatar-scholar.svg",
    characterName: "Character B",
    factionId: "astral-weave",
    officialPoints: 2920,
  },
  {
    id: "stu-104",
    handle: "spark_runner",
    displayName: "Player 9",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterName: "Character C",
    factionId: "verdant-pact",
    officialPoints: 1500,
  },
  {
    id: "stu-910",
    handle: "forge_archer",
    displayName: "Player 10",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterName: "Character A",
    factionId: "ember-forge",
    officialPoints: 1480,
  },
  {
    id: "stu-911",
    handle: "comet_drift",
    displayName: "Player 11",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterName: "Character D",
    factionId: "astral-weave",
    officialPoints: 1460,
  },
  {
    id: "stu-912",
    handle: "ash_tactician",
    displayName: "Player 12",
    avatarSrc: "/assets/avatar-scholar.svg",
    characterName: "Character A",
    factionId: "ember-forge",
    officialPoints: 1440,
  },
  {
    id: "stu-913",
    handle: "thorn_sage",
    displayName: "Player 13",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterName: "Character C",
    factionId: "verdant-pact",
    officialPoints: 1420,
  },
  {
    id: "stu-914",
    handle: "nebula_scribe",
    displayName: "Player 14",
    avatarSrc: "/assets/avatar-scholar.svg",
    characterName: "Character B",
    factionId: "astral-weave",
    officialPoints: 1380,
  },
  {
    id: "stu-915",
    handle: "ember_valkyrie",
    displayName: "Player 15",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterName: "Character A",
    factionId: "ember-forge",
    officialPoints: 1360,
  },
  {
    id: "stu-916",
    handle: "fern_strider",
    displayName: "Player 16",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterName: "Character C",
    factionId: "verdant-pact",
    officialPoints: 1350,
  },
  {
    id: "stu-917",
    handle: "prism_runner",
    displayName: "Player 17",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterName: "Character D",
    factionId: "astral-weave",
    officialPoints: 1260,
  },
  {
    id: "stu-103",
    handle: "cipher_knight",
    displayName: "Player 18",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterName: "Character A",
    factionId: "ember-forge",
    officialPoints: 1120,
  },
  {
    id: "stu-919",
    handle: "pyre_runner",
    displayName: "Player 19",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterName: "Character A",
    factionId: "ember-forge",
    officialPoints: 1090,
  },
  {
    id: "stu-920",
    handle: "lunar_glide",
    displayName: "Player 20",
    avatarSrc: "/assets/avatar-scholar.svg",
    characterName: "Character B",
    factionId: "astral-weave",
    officialPoints: 1055,
  },
  {
    id: "stu-921",
    handle: "spark_mason",
    displayName: "Player 21",
    avatarSrc: "/assets/avatar-adventurer.svg",
    characterName: "Character A",
    factionId: "ember-forge",
    officialPoints: 1050,
  },
  {
    id: "stu-922",
    handle: "echo_weaver",
    displayName: "Player 22",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterName: "Character B",
    factionId: "astral-weave",
    officialPoints: 1000,
  },
  {
    id: "stu-923",
    handle: "moss_runner",
    displayName: "Player 23",
    avatarSrc: "/assets/avatar-sentinel.svg",
    characterName: "Character C",
    factionId: "verdant-pact",
    officialPoints: 440,
  },
  {
    id: "stu-204",
    handle: "trail_rookie",
    displayName: "Player 24",
    avatarSrc: "/assets/avatar-ranger.svg",
    characterName: "Character D",
    factionId: "verdant-pact",
    officialPoints: 180,
  },
];

function compareByOfficialScore(
  a: Pick<LeaderboardRosterMember, "officialPoints" | "handle">,
  b: Pick<LeaderboardRosterMember, "officialPoints" | "handle">
): number {
  return b.officialPoints - a.officialPoints || a.handle.localeCompare(b.handle);
}

/**
 * Merges the logged-in mock player cleanly by stable `id` or lowercase `handle`
 * so updates never duplicate the player row in leaderboards or team rosters.
 */
export function buildMergedLeaderboardRoster(
  snapshot: PlayerSessionSnapshot
): LeaderboardRosterMember[] {
  const baseRoster: LeaderboardRosterMember[] = ILLUSTRATIVE_LEADERBOARD_ROSTER.map(
    (member) => ({
      ...member,
      isCurrentUser: false,
    })
  );

  if (!snapshot.isAuthenticated || !snapshot.player) {
    return baseRoster;
  }

  const activePlayer = snapshot.player;
  const activeHandle = activePlayer.handle.trim().toLowerCase();

  const mergedEntry: LeaderboardRosterMember = {
    id: activePlayer.id,
    handle: activePlayer.handle,
    displayName: activePlayer.displayName,
    avatarSrc: activePlayer.avatarSrc,
    characterName: activePlayer.characterName,
    factionId: activePlayer.factionId,
    officialPoints: snapshot.balances.officialPoints,
    isCurrentUser: true,
  };

  const matchIndex = baseRoster.findIndex(
    (entry) =>
      entry.id === activePlayer.id || entry.handle.trim().toLowerCase() === activeHandle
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
  isLeaderboardEmpty: boolean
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
  const mergedRoster = buildMergedLeaderboardRoster(snapshot);

  const rankedIndividuals = mergedRoster
    .filter((member) => member.officialPoints > 0)
    .sort(compareByOfficialScore)
    .map((member, index): RankedPlayerEntry => {
      const team = member.factionId ? teamLookup.get(member.factionId) : null;
      return {
        ...member,
        rank: index + 1,
        teamName: team ? formatTeamDisplayName(team.name) : "Team Pending",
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

  const unsortedTeams = ILLUSTRATIVE_FACTIONS.map((faction) => {
    const membersSorted = mergedRoster
      .filter((member) => member.factionId === faction.id)
      .sort(compareByOfficialScore);

    const derivedTotal = membersSorted.reduce(
      (sum, member) => sum + member.officialPoints,
      0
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
        Boolean(snapshot.isAuthenticated && snapshot.player?.factionId) &&
        snapshot.player?.factionId === faction.id,
      topContributors: allMembers.slice(0, 3),
      allMembers,
    };
  });

  const teamEntries: TeamLeaderboardEntry[] = unsortedTeams
    .sort((a, b) => b.totalOfficialPoints - a.totalOfficialPoints || a.name.localeCompare(b.name))
    .map((team, idx) => ({
      ...team,
      rank: idx + 1,
    }));

  let myTeamBreakdown: MyTeamContributionSummary | null = null;
  if (snapshot.isAuthenticated && snapshot.player?.factionId) {
    const playerTeam = teamEntries.find((team) => team.id === snapshot.player?.factionId);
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
 * Consistency check verifying base fixture member sums equal ILLUSTRATIVE_FACTIONS totals
 * and all base roster IDs and handles are unique.
 */
export function validateLeaderboardFixtureConsistency(): {
  isConsistent: boolean;
  mismatches: Array<{
    factionId: FactionId;
    expectedTotal: number;
    memberSum: number;
  }>;
  duplicateIds: string[];
  duplicateHandles: string[];
} {
  const seenIds = new Set<string>();
  const seenHandles = new Set<string>();
  const duplicateIds: string[] = [];
  const duplicateHandles: string[] = [];

  for (const member of ILLUSTRATIVE_LEADERBOARD_ROSTER) {
    if (seenIds.has(member.id)) {
      duplicateIds.push(member.id);
    }
    seenIds.add(member.id);

    const normalizedHandle = member.handle.trim().toLowerCase();
    if (seenHandles.has(normalizedHandle)) {
      duplicateHandles.push(member.handle);
    }
    seenHandles.add(normalizedHandle);
  }

  const mismatches = ILLUSTRATIVE_FACTIONS.map((faction) => {
    const memberSum = ILLUSTRATIVE_LEADERBOARD_ROSTER.filter(
      (member) => member.factionId === faction.id
    ).reduce((sum, member) => sum + member.officialPoints, 0);

    return {
      factionId: faction.id,
      expectedTotal: faction.totalOfficialPoints,
      memberSum,
    };
  }).filter((item) => item.expectedTotal !== item.memberSum);

  return {
    isConsistent:
      mismatches.length === 0 &&
      duplicateIds.length === 0 &&
      duplicateHandles.length === 0,
    mismatches,
    duplicateIds,
    duplicateHandles,
  };
}
