import { describe, expect, it } from "vitest";
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import { STORE_REWARD_CATALOGUE } from "@/mock-data/fixtures/store.fixture";
import { simulateMockStoreRedemption } from "@/mock-data/mockClient";
import { createSessionCoordinator } from "@/mock-data/sessionCoordinator";
import { UNAUTHENTICATED_SESSION_SNAPSHOT } from "@/mock-data/sessionDefaults";
import {
  deriveSessionNamespace,
  hydrateSessionFromStorage,
  loadAndRecoverNamespace,
  persistGuestLogoutMarker,
  persistSessionState,
  removeSessionNamespace,
  type BrowserStorageLike,
} from "@/mock-data/sessionPersistence";
import {
  checkPlayerHandleAvailability,
  completeStudentOnboarding,
  loginWithCredentials,
  registerStudentAccount,
} from "@/services/authService";
import {
  getHomePlayerStanding,
  getLeaderboardsData,
} from "@/services/leaderboardService";
import {
  getOwnerProfile,
  getPublicProfile,
} from "@/services/profileService";
import {
  authorizeAttemptLaunch,
  probeCampusQrCode,
} from "@/services/sessionService";
import type { OwnerInventoryItem } from "@/types/platform";

function createMemoryStorage(): BrowserStorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

describe("Phase 3.18.1 — Auth, Onboarding, Profiles, Teams & Persistence Integration", () => {
  it("enforces organizer character-to-Team assignment during register -> onboarding -> persist/refresh -> logout -> re-login", async () => {
    const storage = createMemoryStorage();
    const organizerAssignments = {
      emailAssignments: {
        "samira@iiitg.ac.in": "lyra",
        "samira_27@iiitg.ac.in": "lyra",
        "kabir@iiitg.ac.in": "vorn",
      },
    };

    // 0. Unassigned emails are rejected instead of randomly/hash-assigned
    await expect(
      registerStudentAccount("unassigned_user@iiitg.ac.in", "secret123", "secret123")
    ).rejects.toThrow(/No organizer character assignment/i);

    // 1. Samira registers a fresh pass with organizer-assigned character (lyra -> Team 2)
    const regSamira = await registerStudentAccount(
      "samira@iiitg.ac.in",
      "secret123",
      "secret123",
      false,
      organizerAssignments
    );
    expect(regSamira.isAuthenticated).toBe(true);
    expect(regSamira.hasCompletedOnboarding).toBe(false);
    expect(regSamira.player?.characterId).toBe("lyra");
    expect(regSamira.player?.factionId).toBe("astral-weave");
    const tempSamiraNs = deriveSessionNamespace(regSamira, "authenticated")!;
    expect(tempSamiraNs).toBe("auth:stu-mock-new:samira");

    // 2. Samira completes onboarding without selecting a character or Team; Team is derived from organizer assignment
    const onboardSamira = await completeStudentOnboarding(
      {
        displayName: "Samira Verma",
        handle: "samira_27",
        avatarId: "ranger",
        email: regSamira.player?.email,
      },
      false,
      organizerAssignments
    );
    expect(onboardSamira.hasCompletedOnboarding).toBe(true);
    expect(onboardSamira.player?.id).toBe("stu-preview-samira_27");
    expect(onboardSamira.player?.handle).toBe("samira_27");
    expect(onboardSamira.player?.displayName).toBe("Samira Verma");
    expect(onboardSamira.player?.characterId).toBe("lyra");
    expect(onboardSamira.player?.characterName).toBe("Character B");
    expect(onboardSamira.player?.factionId).toBe("astral-weave");
    expect(onboardSamira.player?.factionName).toBe("Team 2");

    removeSessionNamespace(tempSamiraNs, storage);
    const samiraNs = deriveSessionNamespace(onboardSamira, "authenticated")!;
    expect(samiraNs).toBe("auth:stu-preview-samira_27:samira_27");

    // Persist Samira with an earned coupon item
    const samiraCoupon: OwnerInventoryItem = {
      id: "inv-samira-1",
      rewardId: STORE_REWARD_CATALOGUE[4].id,
      title: STORE_REWARD_CATALOGUE[4].title,
      category: "Merch Coupon",
      statusLabel: "Redeemed",
      acquisitionMethod: "redeemable-points",
      acquiredAtLabel: "Dec 13",
    };

    const persistedSamira = persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: {
          snapshot: {
            ...onboardSamira,
            balances: { officialPoints: 0, redeemablePoints: 180 },
            availableCredits: 2,
          },
          attempts: [],
          gameStatsBySlug: {
            "quick-tap": {
              personalBestScore: 300,
              runsLogged: 1,
              creditedRuns: 1,
              decorativeRuns: 0,
            },
          },
          recentActivity: [],
        },
        inventoryItems: [samiraCoupon],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-12T10:00:00.000Z",
      },
      storage
    );
    expect(persistedSamira.ok).toBe(true);
    // Storage never retains email or phone
    expect(persistedSamira.serialized).not.toContain("samira@iiitg.ac.in");

    // 3. Page refresh while logged in restores Samira cleanly
    const refreshed = hydrateSessionFromStorage("2027-01-12T10:01:00.000Z", storage);
    expect(refreshed.status).toBe("restored");
    if (refreshed.status !== "restored") return;
    expect(refreshed.state.snapshot.player?.displayName).toBe("Samira Verma");
    expect(refreshed.meta.inventoryItems).toHaveLength(1);

    // 4. Logout -> stays guest across refresh
    expect(persistGuestLogoutMarker(storage)).toBe(true);
    expect(hydrateSessionFromStorage("2027-01-12T10:02:00.000Z", storage).status).toBe(
      "explicit-guest"
    );

    // 5. Switch to a second onboarded student Kabir (vorn -> Team 3) and confirm full isolation
    const regKabir = await registerStudentAccount(
      "kabir@iiitg.ac.in",
      "kabirpass",
      "kabirpass",
      false,
      organizerAssignments
    );
    const onboardKabir = await completeStudentOnboarding(
      {
        displayName: "Kabir Sen",
        handle: "kabir_27",
        avatarId: "scholar",
        email: regKabir.player?.email,
      },
      false,
      organizerAssignments
    );
    expect(onboardKabir.player?.characterId).toBe("vorn");
    expect(onboardKabir.player?.factionId).toBe("verdant-pact");
    expect(onboardKabir.player?.factionName).toBe("Team 3");
    const kabirNs = deriveSessionNamespace(onboardKabir, "authenticated")!;
    expect(kabirNs).toBe("auth:stu-preview-kabir_27:kabir_27");
    expect(kabirNs).not.toBe(samiraNs);

    persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: {
          snapshot: onboardKabir,
          attempts: [],
          gameStatsBySlug: {},
          recentActivity: [],
        },
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-12T10:03:00.000Z",
      },
      storage
    );

    const kabirCheck = loadAndRecoverNamespace(kabirNs, "2027-01-12T10:03:30.000Z", storage);
    expect(kabirCheck.found).toBe(true);
    if (kabirCheck.found) {
      expect(kabirCheck.state.snapshot.balances).toEqual({
        officialPoints: 0,
        redeemablePoints: 0,
      });
      expect(kabirCheck.state.snapshot.availableCredits).toBe(3);
      expect(kabirCheck.state.snapshot.player?.factionId).toBe("verdant-pact");
      expect(kabirCheck.meta.inventoryItems).toEqual([]);
    }

    // 6. Samira logs back in using her onboarded handle credential -> exact namespace match restores her session
    const samiraLogin = await loginWithCredentials(
      "samira_27@iiitg.ac.in",
      "testpass",
      false,
      organizerAssignments
    );
    expect(samiraLogin.player?.characterId).toBe("lyra");
    expect(samiraLogin.player?.factionId).toBe("astral-weave");
    const loginNs = deriveSessionNamespace(samiraLogin, "authenticated");
    expect(loginNs).toBe(samiraNs);

    const samiraRestored = loadAndRecoverNamespace(
      loginNs!,
      "2027-01-12T10:04:00.000Z",
      storage
    );
    expect(samiraRestored.found).toBe(true);
    if (samiraRestored.found) {
      expect(samiraRestored.state.snapshot.player?.displayName).toBe("Samira Verma");
      expect(samiraRestored.state.snapshot.player?.characterName).toBe("Character B");
      expect(samiraRestored.state.snapshot.player?.factionId).toBe("astral-weave");
      expect(samiraRestored.state.snapshot.balances.redeemablePoints).toBe(180);
      expect(samiraRestored.meta.inventoryItems[0]?.id).toBe("inv-samira-1");
    }
  });

  it("enforces onboarding handle validation and blocks taken mock handles", async () => {
    const takenCheck = await checkPlayerHandleAvailability("cipher_knight");
    expect(takenCheck.available).toBe(false);

    await expect(
      completeStudentOnboarding({
        displayName: "Duplicate Knight",
        handle: "cipher_knight",
        avatarId: "vanguard",
        email: "student@iiitg.ac.in",
      })
    ).rejects.toThrow(/already taken/i);

    await expect(
      completeStudentOnboarding({
        displayName: "A",
        handle: "valid_handle_27",
        avatarId: "vanguard",
        email: "student@iiitg.ac.in",
      })
    ).rejects.toThrow(/between 2 and 24/i);

    await expect(
      completeStudentOnboarding({
        displayName: "Unassigned Student",
        handle: "valid_handle_28",
        avatarId: "vanguard",
        email: "missing_assignment@iiitg.ac.in",
      })
    ).rejects.toThrow(/No organizer character assignment/i);
  });

  it("enforces strict public vs private profile boundaries across My Profile and Public Player Profile", () => {
    const base = DEV_PRESETS["level-3-active"].snapshot;
    const ownerSnapshot = {
      ...base,
      player: {
        ...base.player!,
        email: "private.cipher@iiitg.ac.in",
        phone: "+91-9876543210",
      },
      balances: {
        officialPoints: 1120,
        redeemablePoints: 890,
      },
      availableCredits: 4,
    };
    const ownerInventory: OwnerInventoryItem[] = [
      {
        id: "inv-priv-ticket",
        title: "Ticket 1",
        category: "Event Ticket",
        statusLabel: "Issued",
        acquisitionMethod: "redeemable-points",
        acquiredAtLabel: "Dec 13",
        ticketEntryStatus: "issued",
      },
    ];

    const ownerProfile = getOwnerProfile(
      ownerSnapshot,
      false,
      ownerInventory,
      DEV_PRESETS["level-3-active"].initialGameStats ?? {}
    );
    expect(ownerProfile).not.toBeNull();
    expect(ownerProfile?.email).toBe("private.cipher@iiitg.ac.in");
    expect(ownerProfile?.phone).toBe("+91-9876543210");
    expect(ownerProfile?.redeemablePoints).toBe(890);
    expect(ownerProfile?.availableCredits).toBe(4);
    expect(ownerProfile?.inventoryItems).toHaveLength(1);

    // Inspecting both current player's public profile and another contender's public profile
    const selfPublic = getPublicProfile(
      "cipher_knight",
      ownerSnapshot,
      false,
      DEV_PRESETS["level-3-active"].initialGameStats ?? {}
    );
    const otherPublic = getPublicProfile(
      "blaze_sovereign",
      ownerSnapshot,
      false,
      DEV_PRESETS["level-3-active"].initialGameStats ?? {}
    );

    expect(selfPublic).not.toBeNull();
    expect(otherPublic).not.toBeNull();
    for (const pub of [selfPublic!, otherPublic!]) {
      expect("email" in pub).toBe(false);
      expect("phone" in pub).toBe(false);
      expect("redeemablePoints" in pub).toBe(false);
      expect("availableCredits" in pub).toBe(false);
      expect("inventoryItems" in pub).toBe(false);
      expect(pub.officialPoints).toBeGreaterThan(0);
    }

    // Unknown or empty handles return null safely
    expect(getPublicProfile("", ownerSnapshot, false, {})).toBeNull();
    expect(getPublicProfile("ghost_unknown_id", ownerSnapshot, false, {})).toBeNull();
  });

  it("keeps Home, Leaderboards, Team Hub, My Profile, and Public Profile team/rank metrics consistent across 4 Teams and empty states", async () => {
    const active = DEV_PRESETS["level-3-active"];
    const coordinator = createSessionCoordinator({
      authorizeLaunch: async (mode) => ({ grantedMode: mode }),
      processStoreRedemption: simulateMockStoreRedemption,
      now: () => ({ nowMs: 1_700_000_000_000, iso: "2027-01-12T12:00:00.000Z" }),
    });
    coordinator.resetSession({
      snapshot: active.snapshot,
      gameStatsBySlug: active.initialGameStats ?? {},
      recentActivity: active.recentActivity,
    });

    // Legitimate +200 credited run raises Official Points 1120 -> 1320 (capped cleanly inside 1500)
    const launch = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    const settled = coordinator.completeGameAttempt(launch.attemptId, 200, "Rune Pulse");
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;

    const updatedSnapshot = coordinator.getState().snapshot;
    const updatedStats = coordinator.getState().gameStatsBySlug;

    const homeStanding = getHomePlayerStanding(updatedSnapshot, false);
    const lbData = getLeaderboardsData(updatedSnapshot, false);
    const myProfile = getOwnerProfile(updatedSnapshot, false, [], updatedStats)!;
    const pubProfile = getPublicProfile("cipher_knight", updatedSnapshot, false, updatedStats)!;

    expect(homeStanding.officialPoints).toBe(1320);
    expect(homeStanding.individualRank).toBe(lbData.currentUserStanding?.entry?.rank);
    expect(myProfile.publicProfile.overallRank).toBe(homeStanding.individualRank);
    expect(pubProfile.overallRank).toBe(homeStanding.individualRank);

    expect(homeStanding.team?.rank).toBe(lbData.myTeamBreakdown?.team.rank);
    expect(homeStanding.team?.totalOfficialPoints).toBe(
      lbData.myTeamBreakdown?.team.totalOfficialPoints
    );
    expect(myProfile.publicProfile.team?.totalOfficialPoints).toBe(
      lbData.myTeamBreakdown?.team.totalOfficialPoints
    );
    expect(pubProfile.team?.memberTeamRank).toBe(
      lbData.myTeamBreakdown?.currentUserContribution?.teamRank
    );
    expect(pubProfile.team?.contributionPercent).toBe(
      lbData.myTeamBreakdown?.currentUserContribution?.contributionPercent
    );

    // Team 4 zero-state + Empty Leaderboard states preserve derived Team while degrading ranks cleanly
    const emptyZero = DEV_PRESETS["empty-zero-state"];
    const pendingHome = getHomePlayerStanding(emptyZero.snapshot, true);
    const pendingLb = getLeaderboardsData(emptyZero.snapshot, true);
    const pendingProfile = getOwnerProfile(emptyZero.snapshot, true, [], {})!;

    expect(pendingHome).toEqual({
      officialPoints: 0,
      individualRank: null,
      team: {
        id: "cobalt-crest",
        name: "Team 4",
        crestSrc: "/assets/crest-cobalt.svg",
        rank: null,
        totalOfficialPoints: null,
        playerContributionPoints: 0,
      },
    });
    expect(pendingLb.teamEntries).toEqual([]);
    expect(pendingLb.myTeamBreakdown).toBeNull();
    expect(pendingProfile.publicProfile.team?.id).toBe("cobalt-crest");
    expect(pendingProfile.publicProfile.team?.name).toBe("Team 4");
    expect(pendingProfile.publicProfile.team?.rank).toBeNull();
    expect(pendingProfile.publicProfile.overallRank).toBeNull();

    // Contradictory player assignment fails closed across owner profile
    const invalidCompetitor = {
      ...emptyZero.snapshot,
      player: {
        ...emptyZero.snapshot.player!,
        characterId: "kaelen",
        factionId: "cobalt-crest" as const,
      },
    };
    expect(getOwnerProfile(invalidCompetitor, false, [], {})).toBeNull();
  });

  it("blocks guest users from owner profiles, gameplay launch, campus QR unlocks, and Store redemptions", async () => {
    expect(getOwnerProfile(UNAUTHENTICATED_SESSION_SNAPSHOT, false, [], {})).toBeNull();

    await expect(
      authorizeAttemptLaunch("credited", UNAUTHENTICATED_SESSION_SNAPSHOT)
    ).rejects.toThrow(/Sign in is required/i);
    await expect(
      authorizeAttemptLaunch("decorative", UNAUTHENTICATED_SESSION_SNAPSHOT)
    ).rejects.toThrow(/Sign in is required/i);

    const qrRes = await probeCampusQrCode("YUVAAN-LVL-0", UNAUTHENTICATED_SESSION_SNAPSHOT);
    expect(qrRes.status).toBe("invalid");
    expect(qrRes.message).toMatch(/Sign in/i);

    const storeRes = await simulateMockStoreRedemption(
      STORE_REWARD_CATALOGUE[0],
      UNAUTHENTICATED_SESSION_SNAPSHOT,
      "redeemable-points"
    );
    expect(storeRes.status).toBe("unauthenticated");
  });
});
