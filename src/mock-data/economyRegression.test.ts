import { describe, expect, it } from "vitest";
import { PROVISIONAL_GAME_SCORING_CONFIG } from "@/mock-data/fixtures/scoring.fixture";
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
  type BrowserStorageLike,
} from "@/mock-data/sessionPersistence";
import {
  getStudentTicket,
  listEvents,
  listStudentTickets,
} from "@/services/eventsService";
import { buildRunOutcomeView } from "@/services/gamesService";
import {
  getHomePlayerStanding,
  getLeaderboardsData,
} from "@/services/leaderboardService";
import { getPublicProfile } from "@/services/profileService";
import {
  authorizeAttemptLaunch,
  probeCampusQrCode,
} from "@/services/sessionService";
import type { GlobalLevel, PlayerSessionSnapshot, StorePurchaseResult } from "@/types/platform";

function createTestSnapshot(
  overrides: Partial<PlayerSessionSnapshot> = {},
): PlayerSessionSnapshot {
  const level: GlobalLevel = overrides.levelInfo?.currentLevel ?? 0;
  const officialPoints = overrides.balances?.officialPoints ?? 0;
  const caps: Record<GlobalLevel, number | null> = {
    0: 0,
    1: 500,
    2: 1000,
    3: 1500,
    4: 2000,
    5: 3000,
    6: null,
  };
  const cap = caps[level];

  return {
    isAuthenticated: true,
    hasCompletedOnboarding: true,
    player: {
      id: "stu-reg-1",
      handle: "regression_runner",
      displayName: "Regression Runner",
      avatarSrc: "/assets/avatar-adventurer.svg",
      characterId: "kaelen",
      characterName: "Character A",
      factionId: "ember-forge",
      factionName: "Team 1",
      individualRank: null,
      factionContributionPoints: 0,
      ...overrides.player,
    },
    balances: {
      officialPoints,
      redeemablePoints: 0,
      ...overrides.balances,
    },
    availableCredits: 10,
    levelInfo: {
      currentLevel: level,
      levelTitle: `Level ${level}`,
      officialScoreCap: cap,
      remainingCapRoom: cap === null ? null : Math.max(0, cap - officialPoints),
      isCapReached: level > 0 && cap !== null && officialPoints >= cap,
      isOfficialScoringUnlocked: level > 0,
      ...overrides.levelInfo,
    },
    ...overrides,
  };
}

describe("Phase 3.17.2G — Full Scoring, QR, Store & Economy Regression", () => {
  it("enforces sequential QR unlocks (0 -> 6), settlement-time QR eligibility, event-ticket QR separation, and uncapped Level 6", async () => {
    const coordinator = createSessionCoordinator({
      authorizeLaunch: authorizeAttemptLaunch,
      processStoreRedemption: simulateMockStoreRedemption,
    });

    coordinator.resetSession({ snapshot: createTestSnapshot({ availableCredits: 10 }) });

    // Event ticket QR never unlocks any quest level
    const ticketScan = await probeCampusQrCode(
      "YVN27-FIN-8951",
      coordinator.getState().snapshot,
    );
    expect(ticketScan.status).toBe("event-ticket");
    expect(coordinator.getState().snapshot.levelInfo.currentLevel).toBe(0);

    // Out-of-order Quest QRs at Level 0 (e.g. Level 1 QR / Level 2 QR) must be rejected before Level 0 QR unlocks Level 1
    const prematureLvl1Qr = await probeCampusQrCode(
      "YUVAAN-LVL-1",
      coordinator.getState().snapshot,
    );
    expect(prematureLvl1Qr.status).toBe("cap-not-reached");
    expect(coordinator.getState().snapshot.levelInfo.currentLevel).toBe(0);

    // Invalid payloads remain rejected at Level 0 without changing state
    for (const invalidCode of ["YUVAAN-LVL-6", "YUVAAN-LVL-7", "UNKNOWN-QR", "", "OVERSIZED-QR-123456"]) {
      const invalidRes = await probeCampusQrCode(
        invalidCode,
        coordinator.getState().snapshot,
      );
      expect(invalidRes.status).toBe("invalid");
      expect(coordinator.getState().snapshot.levelInfo.currentLevel).toBe(0);
    }

    // Launch a credited run while at Level 0
    const l0InFlight = await coordinator.launchGameAttempt("tower-stack", "credited");
    expect(l0InFlight.ok).toBe(true);
    if (!l0InFlight.ok) return;

    // Scan Level 0 Quest QR (YUVAAN-LVL-0) BEFORE completing that in-flight attempt -> unlocks Level 1
    const lvl0Probe = await probeCampusQrCode(
      "YUVAAN-LVL-0",
      coordinator.getState().snapshot,
    );
    expect(lvl0Probe.status).toBe("valid-unlock");
    expect(lvl0Probe.unlockedLevel).toBe(1);
    expect(coordinator.applyLevelUnlock(1).applied).toBe(true);

    // Level 1 QR before hitting Level 1 cap (500), and skipping ahead with Level 2 QR, must both reject;
    // re-scanning Level 0 QR must report already-unlocked
    const lvl1BeforeCap = await probeCampusQrCode(
      "YUVAAN-LVL-1",
      coordinator.getState().snapshot,
    );
    expect(lvl1BeforeCap.status).toBe("cap-not-reached");
    const lvl2Skip = await probeCampusQrCode(
      "YUVAAN-LVL-2",
      coordinator.getState().snapshot,
    );
    expect(lvl2Skip.status).toBe("cap-not-reached");
    const lvl0Dup = await probeCampusQrCode(
      "YUVAAN-LVL-0",
      coordinator.getState().snapshot,
    );
    expect(lvl0Dup.status).toBe("already-unlocked");
    expect(coordinator.applyLevelUnlock(2).applied).toBe(false);

    // Settling the run launched at Level 0 must see settled Level 1 eligibility (award 300 Official + 300 Redeemable)
    const comp1 = coordinator.completeGameAttempt(l0InFlight.attemptId, 300);
    expect(comp1.ok).toBe(true);
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 300,
      redeemablePoints: 300,
    });
    expect(coordinator.getState().snapshot.levelInfo.remainingCapRoom).toBe(200);

    // Reach caps step-by-step through Levels 1 -> 2 -> 3 -> 4 -> 5 -> 6 and earn Redeemable even while capped
    const tierTargets: Array<{ level: GlobalLevel; cap: number; scoreToCap: number }> = [
      { level: 1, cap: 500, scoreToCap: 250 },
      { level: 2, cap: 1000, scoreToCap: 500 },
      { level: 3, cap: 1500, scoreToCap: 500 },
      { level: 4, cap: 2000, scoreToCap: 500 },
      { level: 5, cap: 3000, scoreToCap: 1000 },
    ];

    for (const step of tierTargets) {
      expect(coordinator.getState().snapshot.levelInfo.currentLevel).toBe(step.level);
      const hitCapRun = await coordinator.launchGameAttempt("quick-tap", "credited");
      expect(hitCapRun.ok).toBe(true);
      if (!hitCapRun.ok) return;
      const hitCapComp = coordinator.completeGameAttempt(
        hitCapRun.attemptId,
        step.scoreToCap,
      );
      expect(hitCapComp.ok).toBe(true);
      expect(coordinator.getState().snapshot.balances.officialPoints).toBe(step.cap);
      expect(coordinator.getState().snapshot.levelInfo.isCapReached).toBe(true);

      // Verify capped run STILL earns full Redeemable Points while Official stays at cap
      if (step.level === 2) {
        const extraCappedRun = await coordinator.launchGameAttempt("sky-dash", "credited");
        expect(extraCappedRun.ok).toBe(true);
        if (!extraCappedRun.ok) return;
        const beforeRedeemable = coordinator.getState().snapshot.balances.redeemablePoints;
        coordinator.completeGameAttempt(extraCappedRun.attemptId, 175);
        expect(coordinator.getState().snapshot.balances.officialPoints).toBe(1000);
        expect(coordinator.getState().snapshot.balances.redeemablePoints).toBe(
          beforeRedeemable + 175,
        );
      }

      const nextLevel = (step.level + 1) as GlobalLevel;
      const qrScan = await probeCampusQrCode(
        `YUVAAN-LVL-${step.level}`,
        coordinator.getState().snapshot,
      );
      expect(qrScan.status).toBe("valid-unlock");
      expect(qrScan.unlockedLevel).toBe(nextLevel);
      expect(coordinator.applyLevelUnlock(nextLevel).applied).toBe(true);
    }

    // At max Level 6, YUVAAN-LVL-5 is already unlocked and YUVAAN-LVL-6 does not exist (invalid)
    expect((await probeCampusQrCode("YUVAAN-LVL-5", coordinator.getState().snapshot)).status).toBe(
      "already-unlocked",
    );
    expect((await probeCampusQrCode("YUVAAN-LVL-6", coordinator.getState().snapshot)).status).toBe(
      "invalid",
    );

    // Level 6 is permanently uncapped
    expect(coordinator.getState().snapshot.levelInfo.currentLevel).toBe(6);
    expect(coordinator.getState().snapshot.levelInfo.officialScoreCap).toBeNull();
    const l6Run = await coordinator.launchGameAttempt("sky-dash", "credited");
    expect(l6Run.ok).toBe(true);
    if (!l6Run.ok) return;
    coordinator.completeGameAttempt(l6Run.attemptId, 1200);
    expect(coordinator.getState().snapshot.balances.officialPoints).toBe(4200);
    expect(coordinator.getState().snapshot.levelInfo.isCapReached).toBe(false);
  }, 15_000);

  it("enforces Store currency isolation, rejects non-Redeemable balances, prevents concurrent duplicate purchases, and supports sequential redemptions", async () => {
    const coordinator = createSessionCoordinator({
      authorizeLaunch: async (mode) => ({ grantedMode: mode }),
      processStoreRedemption: simulateMockStoreRedemption,
    });

    const couponReward = STORE_REWARD_CATALOGUE.find(
      (item) => item.id === "coupon-merch-150",
    )!; // cost 120
    const sponsorReward = STORE_REWARD_CATALOGUE.find(
      (item) => item.id === "sponsor-drink-pass",
    )!; // cost 140
    const outOfStockReward = STORE_REWARD_CATALOGUE.find(
      (item) => item.id === "merch-ember-pin",
    )!;

    // 1. High Official Points (5000), high Credits (8), high Decorative Showcase run,
    //    but low Redeemable (50) -> cannot redeem 120-pt reward
    coordinator.resetSession({
      snapshot: createTestSnapshot({
        availableCredits: 8,
        balances: { officialPoints: 5000, redeemablePoints: 50 },
        levelInfo: {
          currentLevel: 6,
          levelTitle: "Level 6",
          officialScoreCap: null,
          remainingCapRoom: null,
          isCapReached: false,
          isOfficialScoringUnlocked: true,
        },
      }),
    });

    const decRun = await coordinator.launchGameAttempt("tower-stack", "decorative");
    expect(decRun.ok).toBe(true);
    if (!decRun.ok) return;
    coordinator.completeGameAttempt(decRun.attemptId, 900);

    const lowBalRes = await coordinator.redeemStoreReward(
      couponReward,
      "redeemable-points",
    );
    expect(lowBalRes.result.status).toBe("insufficient-balance");
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 5000,
      redeemablePoints: 50,
    });
    expect(coordinator.getState().snapshot.availableCredits).toBe(8);

    // Out-of-stock reward rejected without spending points
    coordinator.resetSession({
      snapshot: createTestSnapshot({
        balances: { officialPoints: 5000, redeemablePoints: 300 },
      }),
    });
    const outRes = await coordinator.redeemStoreReward(
      outOfStockReward,
      "redeemable-points",
    );
    expect(outRes.result.status).toBe("out-of-stock");
    expect(coordinator.getState().snapshot.balances.redeemablePoints).toBe(300);

    // Guests rejected from Store redemption
    coordinator.resetSession({ snapshot: UNAUTHENTICATED_SESSION_SNAPSHOT });
    const guestStore = await coordinator.redeemStoreReward(
      couponReward,
      "redeemable-points",
    );
    expect(guestStore.result.status).toBe("unauthenticated");

    // 2. Concurrent duplicate-click lock & sequential repeat purchases
    let resolvePending!: (value: StorePurchaseResult) => void;
    const pendingGate = new Promise<StorePurchaseResult>((resolve) => {
      resolvePending = resolve;
    });
    const lockCoordinator = createSessionCoordinator({
      authorizeLaunch: async (mode) => ({ grantedMode: mode }),
      processStoreRedemption: () => pendingGate,
    });
    lockCoordinator.resetSession({
      snapshot: createTestSnapshot({
        availableCredits: 4,
        balances: { officialPoints: 1200, redeemablePoints: 300 },
      }),
    });

    const firstClickPromise = lockCoordinator.redeemStoreReward(
      couponReward,
      "redeemable-points",
    );
    const duplicateClick = await lockCoordinator.redeemStoreReward(
      couponReward,
      "redeemable-points",
    );
    expect(duplicateClick.result.status).toBe("error");
    expect(duplicateClick.newInventoryItem).toBeUndefined();

    resolvePending({
      status: "success",
      message: "OK",
      updatedRedeemablePoints: 180,
      newInventoryItem: {
        id: "inv-lock-1",
        rewardId: couponReward.id,
        title: couponReward.title,
        category: couponReward.inventoryCategory,
        statusLabel: "Redeemed (Mock)",
        acquisitionMethod: "redeemable-points",
        acquiredAtLabel: "Just now",
      },
    });
    const firstClick = await firstClickPromise;
    expect(firstClick.result.status).toBe("success");
    expect(firstClick.result.updatedRedeemablePoints).toBe(180);

    // Sequential legitimate purchase right after (using standard simulateMockStoreRedemption)
    coordinator.resetSession({
      snapshot: createTestSnapshot({
        availableCredits: 4,
        balances: { officialPoints: 1200, redeemablePoints: 300 },
      }),
    });
    const seq1 = await coordinator.redeemStoreReward(couponReward, "redeemable-points");
    expect(seq1.result.status).toBe("success");
    expect(seq1.result.updatedRedeemablePoints).toBe(180);

    const seq2 = await coordinator.redeemStoreReward(sponsorReward, "redeemable-points");
    expect(seq2.result.status).toBe("success");
    expect(seq2.result.updatedRedeemablePoints).toBe(40);
    // Official Points and Game Credits completely untouched by Store redemptions
    expect(coordinator.getState().snapshot.balances.officialPoints).toBe(1200);
    expect(coordinator.getState().snapshot.availableCredits).toBe(4);

    // Next 120-pt purchase now fails with 40 left
    const seq3Blocked = await coordinator.redeemStoreReward(
      couponReward,
      "redeemable-points",
    );
    expect(seq3Blocked.result.status).toBe("insufficient-balance");
    expect(coordinator.getState().snapshot.balances.redeemablePoints).toBe(40);
  });

  it("maintains end-to-end invariant across credited conversion, PostGameResults, Home, Leaderboard, Team Hub, Store, Decorative runs, and guest defense-in-depth", async () => {
    // 1. Service boundary rejects guest launches in both credited & decorative modes
    await expect(
      authorizeAttemptLaunch("credited", UNAUTHENTICATED_SESSION_SNAPSHOT),
    ).rejects.toThrow();
    await expect(
      authorizeAttemptLaunch("decorative", UNAUTHENTICATED_SESSION_SNAPSHOT),
    ).rejects.toThrow();

    // Verify configured provisional rate expectations exist for all 3 games
    expect(Object.keys(PROVISIONAL_GAME_SCORING_CONFIG).sort()).toEqual([
      "quick-tap",
      "sky-dash",
      "tower-stack",
    ]);

    const customRates = {
      "quick-tap": {
        slug: "quick-tap",
        officialRate: { numerator: 1, denominator: 2 }, // floor(raw / 2)
        redeemableRate: { numerator: 3, denominator: 4 }, // floor(raw * 3 / 4)
      },
    };

    const coordinator = createSessionCoordinator({
      authorizeLaunch: authorizeAttemptLaunch,
      processStoreRedemption: simulateMockStoreRedemption,
      scoringConfigMap: customRates,
    });

    coordinator.resetSession({
      snapshot: createTestSnapshot({
        player: {
          id: "stu-e2e",
          handle: "e2e_contender",
          displayName: "E2E Contender",
          avatarSrc: "/assets/avatar-sentinel.svg",
          characterId: "vorn",
          characterName: "Character C",
          factionId: "verdant-pact",
          factionName: "Team 3",
          individualRank: null,
          factionContributionPoints: 0,
        },
        availableCredits: 3,
        balances: { officialPoints: 0, redeemablePoints: 0 },
        levelInfo: {
          currentLevel: 3,
          levelTitle: "Level 3",
          officialScoreCap: 1500,
          remainingCapRoom: 1500,
          isCapReached: false,
          isOfficialScoringUnlocked: true,
        },
      }),
    });

    // Launch & complete credited run (rawScore = 601 -> official floor(601/2)=300, redeemable floor(601*3/4)=450)
    const launchCred = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(launchCred.ok).toBe(true);
    if (!launchCred.ok) return;
    const settledCred = coordinator.completeGameAttempt(launchCred.attemptId, 601, "Rune Pulse");
    expect(settledCred.ok).toBe(true);
    if (!settledCred.ok) return;

    const postView = buildRunOutcomeView(settledCred.record, settledCred.snapshot);
    expect(postView.officialPointsAwarded).toBe(300);
    expect(postView.redeemablePointsAwarded).toBe(450);
    expect(postView.updatedOfficialBalance).toBe(300);
    expect(postView.updatedRedeemableBalance).toBe(450);
    expect(postView.remainingCapRoom).toBe(1200);
    expect(postView.creditsRemainingAfterRun).toBe(2);

    // Home and Leaderboard match 100%
    const homeAfterCred = getHomePlayerStanding(coordinator.getState().snapshot, false);
    const lbAfterCred = getLeaderboardsData(coordinator.getState().snapshot, false);
    expect(homeAfterCred.officialPoints).toBe(300);
    expect(homeAfterCred.individualRank).toBe(lbAfterCred.currentUserStanding?.entry?.rank);
    expect(homeAfterCred.team?.playerContributionPoints).toBe(300);
    expect(homeAfterCred.team?.totalOfficialPoints).toBe(12700 + 300);
    expect(homeAfterCred.team?.totalOfficialPoints).toBe(
      lbAfterCred.myTeamBreakdown?.team.totalOfficialPoints,
    );

    // Decorative high-score run leaves personalBestScore (601), credits (2), Official (300),
    // Redeemable (450), Home rank, and Team totals untouched
    const launchDec = await coordinator.launchGameAttempt("quick-tap", "decorative");
    expect(launchDec.ok).toBe(true);
    if (!launchDec.ok) return;
    const settledDec = coordinator.completeGameAttempt(launchDec.attemptId, 9999, "Rune Pulse");
    expect(settledDec.ok).toBe(true);
    if (!settledDec.ok) return;

    const decView = buildRunOutcomeView(settledDec.record, settledDec.snapshot);
    expect(decView.officialOutcome).toBe("decorative");
    expect(decView.showcaseScore).toBe(9999);
    expect(decView.officialPointsAwarded).toBe(0);
    expect(decView.redeemablePointsAwarded).toBe(0);

    expect(coordinator.getState().gameStatsBySlug["quick-tap"]).toEqual({
      personalBestScore: 601,
      runsLogged: 2,
      creditedRuns: 1,
      decorativeRuns: 1,
    });
    expect(coordinator.getState().snapshot.availableCredits).toBe(2);
    expect(getHomePlayerStanding(coordinator.getState().snapshot, false)).toEqual(
      homeAfterCred,
    );

    // Store spend deducts only Redeemable (450 - 320 Ticket 1 = 130), preserving Official (300),
    // Home/Leaderboard rank & team totals, and personal best (601)
    const ticketReward = STORE_REWARD_CATALOGUE.find(
      (item) => item.id === "ticket-finale-showcase",
    )!;
    const storeBuy = await coordinator.redeemStoreReward(ticketReward, "redeemable-points");
    expect(storeBuy.result.status).toBe("success");
    expect(storeBuy.newInventoryItem?.category).toBe("Event Ticket");
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 300,
      redeemablePoints: 130,
    });
    expect(getHomePlayerStanding(coordinator.getState().snapshot, false)).toEqual(
      homeAfterCred,
    );
  });

  it("persists QR progression 0 -> 2 (YUVAAN-LVL-0 then YUVAAN-LVL-1) without resetting points, rejects YUVAAN-LVL-6 & duplicates, and keeps team percentages finite", async () => {
    const store = new Map<string, string>();
    const memoryStorage: BrowserStorageLike = {
      getItem: (k) => (store.has(k) ? (store.get(k) ?? null) : null),
      setItem: (k, v) => {
        store.set(k, String(v));
      },
      removeItem: (k) => {
        store.delete(k);
      },
    };

    const coordinator = createSessionCoordinator({
      authorizeLaunch: authorizeAttemptLaunch,
      processStoreRedemption: simulateMockStoreRedemption,
    });
    const baseSnapshot = createTestSnapshot({
      player: {
        id: "stu-preview-questqa",
        handle: "questqa",
        displayName: "Quest QA",
        avatarSrc: "/assets/avatar-adventurer.svg",
        characterId: "kaelen",
        characterName: "Character A",
        factionId: "ember-forge",
        factionName: "Team 1",
        individualRank: null,
        factionContributionPoints: 0,
      },
      availableCredits: 5,
      balances: { officialPoints: 0, redeemablePoints: 0 },
    });
    coordinator.resetSession({ snapshot: baseSnapshot });

    // Out-of-order Level 1 QR and non-existent Level 6 QR must not unlock Level 1 from Level 0
    expect((await probeCampusQrCode("YUVAAN-LVL-1", coordinator.getState().snapshot)).status).toBe(
      "cap-not-reached",
    );
    const lvl6Scan = await probeCampusQrCode("YUVAAN-LVL-6", coordinator.getState().snapshot);
    expect(lvl6Scan.status).toBe("invalid");
    expect(coordinator.getState().snapshot.levelInfo.currentLevel).toBe(0);

    // Event ticket QR must not alter quest progression
    expect((await probeCampusQrCode("YVN27-FIN-8951", coordinator.getState().snapshot)).status).toBe(
      "event-ticket",
    );
    expect(coordinator.getState().snapshot.levelInfo.currentLevel).toBe(0);

    // Level 0 QR (YUVAAN-LVL-0) unlocks Level 1
    const lvl0Scan = await probeCampusQrCode("YUVAAN-LVL-0", coordinator.getState().snapshot);
    expect(lvl0Scan.status).toBe("valid-unlock");
    expect(lvl0Scan.unlockedLevel).toBe(1);
    expect(coordinator.applyLevelUnlock(1).applied).toBe(true);
    // Duplicate applyLevelUnlock(1) and duplicate YUVAAN-LVL-0 are rejected idempotently
    expect(coordinator.applyLevelUnlock(1).applied).toBe(false);
    expect((await probeCampusQrCode("YUVAAN-LVL-0", coordinator.getState().snapshot)).status).toBe(
      "already-unlocked",
    );

    // Level 1 QR before reaching 500 cap, and out-of-order Level 2 QR, are rejected
    expect((await probeCampusQrCode("YUVAAN-LVL-1", coordinator.getState().snapshot)).status).toBe(
      "cap-not-reached",
    );
    expect((await probeCampusQrCode("YUVAAN-LVL-2", coordinator.getState().snapshot)).status).toBe(
      "cap-not-reached",
    );

    const run1 = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(run1.ok).toBe(true);
    if (!run1.ok) return;
    coordinator.completeGameAttempt(run1.attemptId, 500, "Rune Pulse");
    expect(coordinator.getState().snapshot.balances.officialPoints).toBe(500);
    expect(coordinator.getState().snapshot.levelInfo.isCapReached).toBe(true);

    // Level 1 QR (YUVAAN-LVL-1) now unlocks Level 2 -> Official Points remain 500 (never reset!), cap becomes 1,000
    const lvl1Unlock = await probeCampusQrCode("YUVAAN-LVL-1", coordinator.getState().snapshot);
    expect(lvl1Unlock.status).toBe("valid-unlock");
    expect(lvl1Unlock.unlockedLevel).toBe(2);
    expect(coordinator.applyLevelUnlock(2).applied).toBe(true);
    expect((await probeCampusQrCode("YUVAAN-LVL-1", coordinator.getState().snapshot)).status).toBe(
      "already-unlocked",
    );
    expect(coordinator.getState().snapshot.levelInfo.currentLevel).toBe(2);
    expect(coordinator.getState().snapshot.balances.officialPoints).toBe(500);
    expect(coordinator.getState().snapshot.levelInfo.remainingCapRoom).toBe(500);

    // Persist, refresh, log out, log back in -> Level 2 and 500 Official stay intact
    persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: coordinator.getState(),
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-13T09:00:00.000Z",
      },
      memoryStorage,
    );

    const hydrated = hydrateSessionFromStorage("2027-01-13T09:01:00.000Z", memoryStorage);
    expect(hydrated.status).toBe("restored");
    if (hydrated.status !== "restored") return;
    expect(hydrated.state.snapshot.levelInfo.currentLevel).toBe(2);
    expect(hydrated.state.snapshot.balances.officialPoints).toBe(500);

    persistGuestLogoutMarker(memoryStorage);
    expect(hydrateSessionFromStorage("2027-01-13T09:02:00.000Z", memoryStorage).status).toBe(
      "explicit-guest",
    );

    const ns = deriveSessionNamespace(coordinator.getState().snapshot, "authenticated")!;
    const relogin = loadAndRecoverNamespace(ns, "2027-01-13T09:03:00.000Z", memoryStorage);
    expect(relogin.found).toBe(true);
    if (!relogin.found) return;
    expect(relogin.state.snapshot.levelInfo.currentLevel).toBe(2);
    expect(relogin.state.snapshot.balances.officialPoints).toBe(500);

    // Every team member contribution percentage stays finite (no NaN / Infinity)
    const lb = getLeaderboardsData(relogin.state.snapshot, false);
    for (const team of lb.teamEntries) {
      const sum = team.allMembers.reduce((acc, m) => acc + m.officialPoints, 0);
      expect(team.totalOfficialPoints).toBe(sum);
      for (const member of team.allMembers) {
        expect(Number.isFinite(member.contributionPercent)).toBe(true);
        expect(Number.isNaN(member.contributionPercent)).toBe(false);
      }
    }
  }, 15_000);

  it("isolates Store/sponsor/ticket purchases, generates unique ticket refs separated from Quest QRs, persists across refresh/re-login, and keeps public profiles private", async () => {
    const store = new Map<string, string>();
    const memoryStorage: BrowserStorageLike = {
      getItem: (k) => (store.has(k) ? (store.get(k) ?? null) : null),
      setItem: (k, v) => {
        store.set(k, String(v));
      },
      removeItem: (k) => {
        store.delete(k);
      },
    };

    const sponsorReward = STORE_REWARD_CATALOGUE.find(
      (item) => item.id === "sponsor-drink-pass",
    )!; // cost 140
    const ticketReward = STORE_REWARD_CATALOGUE.find(
      (item) => item.id === "ticket-finale-showcase",
    )!; // cost 320

    const coordinator = createSessionCoordinator({
      authorizeLaunch: authorizeAttemptLaunch,
      processStoreRedemption: simulateMockStoreRedemption,
    });
    const baseSnapshot = createTestSnapshot({
      player: {
        id: "stu-store-ticket-qa",
        handle: "store_ticket_qa",
        displayName: "Store Ticket QA",
        avatarSrc: "/assets/avatar-adventurer.svg",
        characterId: "kaelen",
        characterName: "Character A",
        factionId: "ember-forge",
        factionName: "Team 1",
        email: "storeqa@iiitg.ac.in",
        individualRank: null,
        factionContributionPoints: 0,
      },
      availableCredits: 4,
      balances: { officialPoints: 0, redeemablePoints: 0 },
    });
    coordinator.resetSession({ snapshot: baseSnapshot });

    // Credited run at Level 0 awards Redeemable Points spendable in Store (0 Official)
    const credRun = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(credRun.ok).toBe(true);
    if (!credRun.ok) return;
    coordinator.completeGameAttempt(credRun.attemptId, 900, "Rune Pulse");
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 0,
      redeemablePoints: 900,
    });
    expect(coordinator.getState().snapshot.availableCredits).toBe(3);

    // Redeem Sponsor Reward + two sequential Event Tickets rapidly
    const inventory: NonNullable<
      Awaited<ReturnType<typeof coordinator.redeemStoreReward>>["newInventoryItem"]
    >[] = [];
    const rSponsor = await coordinator.redeemStoreReward(sponsorReward, "redeemable-points");
    expect(rSponsor.result.status).toBe("success");
    if (rSponsor.newInventoryItem) inventory.unshift(rSponsor.newInventoryItem);

    const rTicket1 = await coordinator.redeemStoreReward(ticketReward, "redeemable-points");
    expect(rTicket1.result.status).toBe("success");
    if (rTicket1.newInventoryItem) inventory.unshift(rTicket1.newInventoryItem);

    const rTicket2 = await coordinator.redeemStoreReward(ticketReward, "redeemable-points");
    expect(rTicket2.result.status).toBe("success");
    if (rTicket2.newInventoryItem) inventory.unshift(rTicket2.newInventoryItem);

    // Balances: 900 - 140 - 320 - 320 = 120; Official & Credits untouched
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 0,
      redeemablePoints: 120,
    });
    expect(coordinator.getState().snapshot.availableCredits).toBe(3);

    // Both sequential tickets must have unique inventory IDs & unique YVN27-FIN refs
    const derivedTickets = listStudentTickets(inventory, coordinator.getState().snapshot);
    expect(derivedTickets).toHaveLength(2);
    expect(derivedTickets[0].inventoryId).not.toBe(derivedTickets[1].inventoryId);
    expect(derivedTickets[0].ticketRef).toMatch(/^YVN27-FIN-\d{4}$/);
    expect(derivedTickets[1].ticketRef).toMatch(/^YVN27-FIN-\d{4}$/);
    expect(getStudentTicket(derivedTickets[0].inventoryId, inventory, coordinator.getState().snapshot)?.ticketRef).toBe(
      derivedTickets[0].ticketRef,
    );
    expect(getStudentTicket("missing-ticket-id", inventory, coordinator.getState().snapshot)).toBeNull();

    // Every generated ticketRef classifies cleanly as event-ticket in Quest scanner & never unlocks Level 1
    for (const ticket of derivedTickets) {
      const scanOutcome = await probeCampusQrCode(ticket.ticketRef, coordinator.getState().snapshot);
      expect(scanOutcome.status).toBe("event-ticket");
      expect(coordinator.getState().snapshot.levelInfo.currentLevel).toBe(0);
    }

    // Events catalog vs empty simulation
    expect(listEvents(false).length).toBeGreaterThan(0);
    expect(listEvents(true)).toEqual([]);

    // Persist, refresh, logout guest isolation, other account isolation, and re-login restore
    persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: coordinator.getState(),
        inventoryItems: inventory,
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-13T10:00:00.000Z",
      },
      memoryStorage,
    );

    const hydrated = hydrateSessionFromStorage("2027-01-13T10:05:00.000Z", memoryStorage);
    expect(hydrated.status).toBe("restored");
    if (hydrated.status !== "restored") return;
    expect(hydrated.state.snapshot.balances.redeemablePoints).toBe(120);
    expect(hydrated.meta.inventoryItems).toHaveLength(3);
    expect(listStudentTickets(hydrated.meta.inventoryItems, hydrated.state.snapshot)).toHaveLength(2);

    persistGuestLogoutMarker(memoryStorage);
    expect(hydrateSessionFromStorage("2027-01-13T10:06:00.000Z", memoryStorage).status).toBe(
      "explicit-guest",
    );
    expect(listStudentTickets(hydrated.meta.inventoryItems, UNAUTHENTICATED_SESSION_SNAPSHOT)).toEqual([]);

    const otherNs = deriveSessionNamespace(
      createTestSnapshot({
        player: {
          id: "stu-other",
          handle: "other_store_qa",
          displayName: "Other QA",
          avatarSrc: "/assets/avatar-adventurer.svg",
          characterId: "nyx",
          characterName: "Character D",
          factionId: "cobalt-crest",
          factionName: "Team 4",
          individualRank: null,
          factionContributionPoints: 0,
        },
      }),
      "authenticated",
    )!;
    expect(loadAndRecoverNamespace(otherNs, "2027-01-13T10:07:00.000Z", memoryStorage).found).toBe(
      false,
    );

    const originalNs = deriveSessionNamespace(coordinator.getState().snapshot, "authenticated")!;
    const relogin = loadAndRecoverNamespace(originalNs, "2027-01-13T10:08:00.000Z", memoryStorage);
    expect(relogin.found).toBe(true);
    if (!relogin.found) return;
    expect(relogin.state.snapshot.balances.redeemablePoints).toBe(120);
    expect(listStudentTickets(relogin.meta.inventoryItems, relogin.state.snapshot)).toHaveLength(2);

    // Public profile never exposes Redeemable points, Credits, inventory, tickets, or private email
    const publicProfile = getPublicProfile(
      "store_ticket_qa",
      relogin.state.snapshot,
      false,
      relogin.state.gameStatsBySlug,
    );
    expect(publicProfile).not.toBeNull();
    const serializedPublic = JSON.stringify(publicProfile);
    expect(serializedPublic).not.toContain("storeqa@iiitg.ac.in");
    expect(serializedPublic).not.toContain("redeemablePoints");
    expect(serializedPublic).not.toContain("availableCredits");
    expect(serializedPublic).not.toContain("Sponsor Reward 1");
    expect(serializedPublic).not.toContain("YVN27-FIN");
  }, 15_000);
});
