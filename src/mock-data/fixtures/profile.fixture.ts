import { validatePlayerCharacterTeamAssignment } from "@/mock-data/characterTeamMapping";
import { ILLUSTRATIVE_GAMES } from "@/mock-data/fixtures/games.fixture";
import { ILLUSTRATIVE_FACTIONS } from "@/mock-data/fixtures/factions.fixture";
import {
  buildMergedLeaderboardRoster,
  deriveLeaderboardData,
} from "@/mock-data/fixtures/leaderboard.fixture";
import {
  getIllustrativeLevelTier,
  ILLUSTRATIVE_LEVEL_TIERS,
} from "@/mock-data/fixtures/levels.fixture";
import { MOCK_CHARACTER_OPTIONS } from "@/mock-data/fixtures/onboarding.fixture";
import type {
  FantasyCharacterOption,
  GameRunStatEntry,
  GlobalLevel,
  MyProfileData,
  OwnerInventoryItem,
  PlayerGameStatEntry,
  PlayerSessionSnapshot,
  ProfileAchievementItem,
  PublicPlayerProfileData,
} from "@/types/platform";

export const PROFILE_COPY = {
  publicEyebrow: "Public Player Card",
  myEyebrow: "My Profile",
  publicVisibilityNote:
    "Email, phone, Store Points, Game Credits, and inventory stay private ([OPEN DECISION]).",
  statsAchievementDisclaimer:
    "Stats, bests, and badges are illustrative placeholders ([OPEN DECISION]).",
  inventoryDisclaimer:
    "Mock inventory entries only — no real voucher or ticket QRs are issued.",
} as const;

interface AchievementTemplate {
  id: string;
  title: string;
  description: string;
  category: "arena" | "quest" | "team";
  minOfficialPoints?: number;
  minLevel?: GlobalLevel;
  requiresTeam?: boolean;
}

const ILLUSTRATIVE_ACHIEVEMENT_TEMPLATES: AchievementTemplate[] = [
  {
    id: "ach-first-run",
    title: "Badge 1",
    description: "Earned first Official Competition Points.",
    category: "arena",
    minOfficialPoints: 1,
  },
  {
    id: "ach-gate-seeker",
    title: "Badge 2",
    description: "Unlocked Level 1 via Level 0 campus QR.",
    category: "quest",
    minLevel: 1,
  },
  {
    id: "ach-team-ally",
    title: "Badge 3",
    description: "Logged 100+ Official Points toward a team.",
    category: "team",
    minOfficialPoints: 100,
    requiresTeam: true,
  },
  {
    id: "ach-spire-tier",
    title: "Badge 4",
    description: "Reached campus Level 3 or higher.",
    category: "quest",
    minLevel: 3,
  },
  {
    id: "ach-apex-uncapped",
    title: "Badge 5",
    description: "Unlocked Level 6 uncapped Official scoring.",
    category: "quest",
    minLevel: 6,
  },
];

function findCharacterByNameOrId(
  characterId?: string,
  characterName?: string
): FantasyCharacterOption | null {
  if (characterId) {
    const byId = MOCK_CHARACTER_OPTIONS.find((item) => item.id === characterId);
    if (byId) return byId;
  }
  if (characterName) {
    const byName = MOCK_CHARACTER_OPTIONS.find((item) => item.name === characterName);
    if (byName) return byName;
  }
  return null;
}

function deriveIllustrativeLevelFromPoints(officialPoints: number): GlobalLevel {
  if (officialPoints <= 0) return 0;
  for (let idx = ILLUSTRATIVE_LEVEL_TIERS.length - 1; idx >= 1; idx -= 1) {
    const tier = ILLUSTRATIVE_LEVEL_TIERS[idx];
    const prevTier = ILLUSTRATIVE_LEVEL_TIERS[idx - 1];
    const threshold = prevTier?.illustrativeCap ?? 0;
    if (tier.level === 6 && officialPoints > (threshold || 3000)) {
      return 6;
    }
    if (officialPoints >= threshold && tier.level > 0 && officialPoints > 0) {
      if (tier.illustrativeCap === null || officialPoints <= tier.illustrativeCap) {
        return tier.level;
      }
    }
  }
  return 1;
}

/**
 * Explicit illustrative public roster statistics for mock non-current contenders.
 * Kept strictly independent from Official Competition Points (no points-derived scaling).
 */
const ILLUSTRATIVE_ROSTER_GAME_STATS: Record<
  string,
  Record<string, GameRunStatEntry>
> = {
  blaze_sovereign: {
    "tower-stack": { personalBestScore: 1040, runsLogged: 16, creditedRuns: 14, decorativeRuns: 2 },
    "quick-tap": { personalBestScore: 790, runsLogged: 12, creditedRuns: 11, decorativeRuns: 1 },
    "sky-dash": { personalBestScore: 680, runsLogged: 11, creditedRuns: 9, decorativeRuns: 2 },
  },
  apex_warden: {
    "tower-stack": { personalBestScore: 980, runsLogged: 14, creditedRuns: 12, decorativeRuns: 2 },
    "quick-tap": { personalBestScore: 730, runsLogged: 11, creditedRuns: 9, decorativeRuns: 2 },
    "sky-dash": { personalBestScore: 625, runsLogged: 9, creditedRuns: 8, decorativeRuns: 1 },
  },
  cipher_knight: {
    "tower-stack": { personalBestScore: 760, runsLogged: 5, creditedRuns: 4, decorativeRuns: 1 },
    "quick-tap": { personalBestScore: 540, runsLogged: 4, creditedRuns: 3, decorativeRuns: 1 },
    "sky-dash": { personalBestScore: 410, runsLogged: 3, creditedRuns: 3, decorativeRuns: 0 },
  },
};

function buildGameStatsFromMap(
  statsMap: Record<string, GameRunStatEntry>
): PlayerGameStatEntry[] {
  return ILLUSTRATIVE_GAMES
    .filter((game) => {
      const entry = statsMap[game.slug];
      return Boolean(entry && (entry.runsLogged > 0 || entry.personalBestScore !== null));
    })
    .map((game) => {
      const entry = statsMap[game.slug]!;
      return {
        slug: game.slug,
        title: game.title,
        thumbnailSrc: game.thumbnailSrc,
        personalBestScore: entry.personalBestScore,
        runsLogged: entry.runsLogged,
        creditedRuns: entry.creditedRuns,
        decorativeRuns: entry.decorativeRuns,
      };
    });
}

function resolveProfileGameStats(
  handle: string,
  isCurrentUser: boolean,
  isAuthenticated: boolean,
  sessionGameStats: Record<string, GameRunStatEntry>
): PlayerGameStatEntry[] {
  if (isCurrentUser) {
    return isAuthenticated ? buildGameStatsFromMap(sessionGameStats) : [];
  }

  const staticRosterMap =
    ILLUSTRATIVE_ROSTER_GAME_STATS[handle.trim().toLowerCase()];
  return staticRosterMap ? buildGameStatsFromMap(staticRosterMap) : [];
}

function buildAchievements(
  officialPoints: number,
  unlockedLevel: GlobalLevel,
  hasTeam: boolean,
  isEmptyExtras: boolean
): ProfileAchievementItem[] {
  return ILLUSTRATIVE_ACHIEVEMENT_TEMPLATES.map((template) => {
    if (isEmptyExtras) {
      return {
        id: template.id,
        title: template.title,
        description: template.description,
        category: template.category,
        unlocked: false,
      };
    }

    const meetsPoints =
      template.minOfficialPoints === undefined ||
      officialPoints >= template.minOfficialPoints;
    const meetsLevel =
      template.minLevel === undefined || unlockedLevel >= template.minLevel;
    const meetsTeam = !template.requiresTeam || hasTeam;

    return {
      id: template.id,
      title: template.title,
      description: template.description,
      category: template.category,
      unlocked: meetsPoints && meetsLevel && meetsTeam,
    };
  });
}

function normalizeLookupKey(rawParam: string): string {
  return decodeURIComponent(rawParam).trim().replace(/^@+/, "").toLowerCase();
}

/**
 * Resolves a public-only profile by handle or id without exposing private fields.
 */
export function resolvePublicPlayerProfile(
  playerParam: string,
  snapshot: PlayerSessionSnapshot,
  isLeaderboardEmpty: boolean,
  sessionGameStats: Record<string, GameRunStatEntry>
): PublicPlayerProfileData | null {
  const lookupKey = normalizeLookupKey(playerParam);
  if (!lookupKey) {
    return null;
  }

  const mergedRoster = buildMergedLeaderboardRoster(snapshot);
  const rosterMember = mergedRoster.find(
    (entry) =>
      entry.handle.trim().toLowerCase() === lookupKey ||
      entry.id.trim().toLowerCase() === lookupKey
  );

  if (!rosterMember) {
    return null;
  }

  const { individualEntries, teamEntries } = deriveLeaderboardData(
    snapshot,
    isLeaderboardEmpty
  );

  const assignmentValidation = validatePlayerCharacterTeamAssignment(
    rosterMember,
    { requireAssignment: true }
  );
  const resolvedTeamId = assignmentValidation.ok
    ? assignmentValidation.assignment.teamId
    : null;
  const resolvedCharacterId = assignmentValidation.ok
    ? assignmentValidation.assignment.characterId
    : rosterMember.characterId;

  const rankedEntry = individualEntries.find((e) => e.id === rosterMember.id) ?? null;
  const teamEntry = resolvedTeamId
    ? teamEntries.find((t) => t.id === resolvedTeamId) ?? null
    : null;
  const staticTeam = resolvedTeamId
    ? ILLUSTRATIVE_FACTIONS.find((f) => f.id === resolvedTeamId) ?? null
    : null;
  const teamMemberRow = teamEntry?.allMembers.find((m) => m.id === rosterMember.id) ?? null;

  const isCurrentUser = Boolean(rosterMember.isCurrentUser);
  const unlockedLevel: GlobalLevel = isCurrentUser
    ? snapshot.levelInfo.currentLevel
    : deriveIllustrativeLevelFromPoints(rosterMember.officialPoints);
  const levelTier = getIllustrativeLevelTier(unlockedLevel);

  const isEmptyExtras =
    isCurrentUser &&
    snapshot.levelInfo.currentLevel === 0 &&
    snapshot.balances.officialPoints === 0;

  const character = findCharacterByNameOrId(
    resolvedCharacterId,
    rosterMember.characterName
  );

  const allAchievements = buildAchievements(
    rosterMember.officialPoints,
    unlockedLevel,
    Boolean(resolvedTeamId),
    isEmptyExtras
  );

  return {
    id: rosterMember.id,
    handle: rosterMember.handle,
    displayName: rosterMember.displayName,
    avatarSrc: rosterMember.avatarSrc,
    isCurrentUser,
    character,
    team:
      teamEntry !== null
        ? {
            id: teamEntry.id,
            name: teamEntry.name,
            crestSrc: teamEntry.crestSrc,
            rank: teamEntry.rank,
            totalOfficialPoints: teamEntry.totalOfficialPoints,
            memberCount: teamEntry.memberCount,
            memberTeamRank: teamMemberRow?.teamRank ?? null,
            contributionPercent: teamMemberRow?.contributionPercent ?? 0,
          }
        : staticTeam !== null
          ? {
              id: staticTeam.id,
              name: staticTeam.name,
              crestSrc: staticTeam.crestSrc,
              rank: null,
              totalOfficialPoints: 0,
              memberCount: 0,
              memberTeamRank: null,
              contributionPercent: 0,
            }
          : null,
    officialPoints: rosterMember.officialPoints,
    overallRank: rankedEntry?.rank ?? null,
    unlockedLevel,
    levelTitle: levelTier.title,
    gameStats: resolveProfileGameStats(
      rosterMember.handle,
      isCurrentUser,
      snapshot.isAuthenticated,
      sessionGameStats
    ),
    achievements: allAchievements.filter((a) => a.unlocked),
  };
}

/**
 * Resolves the authenticated owner profile view-model (returns null when logged out).
 */
export function resolveMyProfileData(
  snapshot: PlayerSessionSnapshot,
  isLeaderboardEmpty: boolean,
  sessionInventoryItems: OwnerInventoryItem[],
  sessionGameStats: Record<string, GameRunStatEntry>
): MyProfileData | null {
  if (!snapshot.isAuthenticated || !snapshot.player) {
    return null;
  }

  const assignmentValidation = validatePlayerCharacterTeamAssignment(
    snapshot.player,
    { requireAssignment: true }
  );
  if (!assignmentValidation.ok) {
    return null;
  }

  const publicProfile = resolvePublicPlayerProfile(
    snapshot.player.handle,
    snapshot,
    isLeaderboardEmpty,
    sessionGameStats
  );

  if (!publicProfile) {
    return null;
  }

  const fullAchievements = buildAchievements(
    snapshot.balances.officialPoints,
    snapshot.levelInfo.currentLevel,
    Boolean(assignmentValidation.assignment.teamId),
    snapshot.levelInfo.currentLevel === 0 &&
      snapshot.balances.officialPoints === 0
  );

  return {
    publicProfile: {
      ...publicProfile,
      achievements: fullAchievements,
    },
    redeemablePoints: snapshot.balances.redeemablePoints,
    availableCredits: snapshot.availableCredits,
    levelInfo: snapshot.levelInfo,
    email: snapshot.player.email ?? null,
    phone: snapshot.player.phone ?? null,
    inventoryItems: sessionInventoryItems,
  };
}
