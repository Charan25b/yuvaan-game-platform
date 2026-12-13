import { describe, expect, it } from "vitest";
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import { STORE_REWARD_CATALOGUE } from "@/mock-data/fixtures/store.fixture";
import { simulateMockStoreRedemption } from "@/mock-data/mockClient";
import { createSessionCoordinator } from "@/mock-data/sessionCoordinator";
import { UNAUTHENTICATED_SESSION_SNAPSHOT } from "@/mock-data/sessionDefaults";
import type { GlobalLevel, PlayerSessionSnapshot, StorePurchaseResult } from "@/types/platform";

function buildSnapshot(overrides: Partial<PlayerSessionSnapshot> = {}): PlayerSessionSnapshot {
  const level: GlobalLevel = overrides.levelInfo?.currentLevel ?? 1;
  const officialPoints = overrides.balances?.officialPoints ?? 100;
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
      id: "stu-coord-1",
      handle: "coord_tester",
      displayName: "Player 18",
      avatarSrc: "/assets/avatar-adventurer.svg",
      characterId: "kaelen",
      characterName: "Character A",
      factionId: "ember-forge",
      factionName: "Team 1",
      individualRank: 18,
      factionContributionPoints: officialPoints,
    },
    balances: {
      officialPoints,
      redeemablePoints: 300,
      ...overrides.balances,
    },
    availableCredits: 3,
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

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("createSessionCoordinator — launch, settlement, concurrency & isolation", () => {
  it("consumes 1 credit on credited launch, 0 on decorative, and blocks concurrent last-credit double launch", async () => {
    const authGate = createDeferred<{ grantedMode: "credited" | "decorative" }>();
    let commitCount = 0;

    const coordinator = createSessionCoordinator({
      authorizeLaunch: () => authGate.promise,
      processStoreRedemption: simulateMockStoreRedemption,
      onCommitLifecycleState: () => {
        commitCount += 1;
      },
      now: () => ({ nowMs: 1_700_000_000_000, iso: "2027-01-10T10:00:00.000Z" }),
    });

    coordinator.resetSession({ snapshot: buildSnapshot({ availableCredits: 1 }) });
    const commitsAfterReset = commitCount;

    // Concurrent calls when only 1 credit remains
    const firstLaunchPromise = coordinator.launchGameAttempt("quick-tap", "credited");
    const concurrentSecondLaunch = await coordinator.launchGameAttempt("quick-tap", "credited");

    expect(concurrentSecondLaunch.ok).toBe(false);
    if (!concurrentSecondLaunch.ok) {
      expect(concurrentSecondLaunch.reason).toBe("launch-in-progress");
    }
    // Credit must not be deducted until authorizeLaunch resolves
    expect(coordinator.getState().snapshot.availableCredits).toBe(1);
    expect(commitCount).toBe(commitsAfterReset);

    authGate.resolve({ grantedMode: "credited" });
    const firstLaunch = await firstLaunchPromise;
    expect(firstLaunch.ok).toBe(true);
    if (!firstLaunch.ok) return;

    expect(coordinator.getState().snapshot.availableCredits).toBe(0);
    expect(firstLaunch.record.status).toBe("launched");
    expect(firstLaunch.record.creditConsumed).toBe(true);

    // Zero-credit credited attempt now rejects; decorative attempt succeeds
    const fastCoordinator = createSessionCoordinator({
      authorizeLaunch: async (mode) => ({ grantedMode: mode }),
      processStoreRedemption: simulateMockStoreRedemption,
    });
    fastCoordinator.resetSession({ snapshot: buildSnapshot({ availableCredits: 0 }) });

    const zeroCredited = await fastCoordinator.launchGameAttempt("tower-stack", "credited");
    expect(zeroCredited.ok).toBe(false);
    if (!zeroCredited.ok) {
      expect(zeroCredited.reason).toBe("insufficient-credits");
    }

    const zeroDecorative = await fastCoordinator.launchGameAttempt("tower-stack", "decorative");
    expect(zeroDecorative.ok).toBe(true);
    if (zeroDecorative.ok) {
      expect(zeroDecorative.record.creditConsumed).toBe(false);
      expect(fastCoordinator.getState().snapshot.availableCredits).toBe(0);
    }
  });

  it("blocks guests on both credited and decorative modes and handles failed launch auth without credit loss", async () => {
    const coordinator = createSessionCoordinator({
      authorizeLaunch: async () => {
        throw new Error("Simulated auth error.");
      },
      processStoreRedemption: simulateMockStoreRedemption,
    });

    coordinator.resetSession({ snapshot: UNAUTHENTICATED_SESSION_SNAPSHOT });
    const guestCredited = await coordinator.launchGameAttempt("sky-dash", "credited");
    const guestDecorative = await coordinator.launchGameAttempt("sky-dash", "decorative");
    expect(guestCredited.ok).toBe(false);
    expect(guestDecorative.ok).toBe(false);

    coordinator.resetSession({ snapshot: buildSnapshot({ availableCredits: 3 }) });
    const authFail = await coordinator.launchGameAttempt("sky-dash", "credited");
    expect(authFail.ok).toBe(false);
    if (!authFail.ok) {
      expect(authFail.reason).toBe("launch-authorization-failed");
    }
    expect(coordinator.getState().snapshot.availableCredits).toBe(3);
    expect(coordinator.getState().attempts).toHaveLength(0);
  });

  it("completes launched attempts once, returns committed results, rejects duplicate/cross-terminal settlements, and tolerates invalid rawScore before valid retry", async () => {
    const coordinator = createSessionCoordinator({
      authorizeLaunch: async (mode) => ({ grantedMode: mode }),
      processStoreRedemption: simulateMockStoreRedemption,
    });

    coordinator.resetSession({
      snapshot: buildSnapshot({
        availableCredits: 4,
        balances: { officialPoints: 200, redeemablePoints: 100 },
      }),
    });

    const launch = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(launch.ok).toBe(true);
    if (!launch.ok) return;

    // Invalid raw score must not settle, must not award points, and must leave attempt launchable for completion
    const badComplete = coordinator.completeGameAttempt(launch.attemptId, -25, "Rune Pulse");
    expect(badComplete.ok).toBe(false);
    if (!badComplete.ok) {
      expect(badComplete.reason).toBe("invalid-raw-score");
    }
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 200,
      redeemablePoints: 100,
    });

    const comp = coordinator.completeGameAttempt(launch.attemptId, 180, "Rune Pulse");
    expect(comp.ok).toBe(true);
    if (!comp.ok) return;

    expect(comp.record.status).toBe("completed");
    expect(comp.record.officialPointsAwarded).toBe(180);
    expect(comp.record.redeemablePointsAwarded).toBe(180);
    expect(comp.snapshot.balances).toEqual({
      officialPoints: 380,
      redeemablePoints: 280,
    });
    expect(comp.snapshot.levelInfo.remainingCapRoom).toBe(120);

    // Duplicate completion cannot award twice
    const dupComp = coordinator.completeGameAttempt(launch.attemptId, 180, "Rune Pulse");
    expect(dupComp.ok).toBe(false);
    if (!dupComp.ok) {
      expect(dupComp.reason).toBe("attempt-already-settled");
      expect(dupComp.existingStatus).toBe("completed");
    }
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 380,
      redeemablePoints: 280,
    });

    // Abandoned and failed attempts reject subsequent completion without credit refund
    const abLaunch = await coordinator.launchGameAttempt("tower-stack", "credited");
    expect(abLaunch.ok).toBe(true);
    if (!abLaunch.ok) return;
    const abRes = coordinator.abandonGameAttempt(abLaunch.attemptId);
    expect(abRes.ok).toBe(true);
    expect(coordinator.getState().snapshot.availableCredits).toBe(2);
    expect(
      coordinator.completeGameAttempt(abLaunch.attemptId, 400).ok,
    ).toBe(false);

    const errLaunch = await coordinator.launchGameAttempt("sky-dash", "credited");
    expect(errLaunch.ok).toBe(true);
    if (!errLaunch.ok) return;
    const errRes = coordinator.failGameAttempt(errLaunch.attemptId, "Stage crashed.");
    expect(errRes.ok).toBe(true);
    expect(coordinator.getState().snapshot.availableCredits).toBe(1);
    expect(
      coordinator.completeGameAttempt(errLaunch.attemptId, 400).ok,
    ).toBe(false);
  });

  it("preserves interleaved Store redemption and game settlement balance updates cleanly", async () => {
    const storeGate = createDeferred<StorePurchaseResult>();
    const reward = STORE_REWARD_CATALOGUE.find((item) => item.redeemableCost !== null)!;
    const cost = reward.redeemableCost!;

    const coordinator = createSessionCoordinator({
      authorizeLaunch: async (mode) => ({ grantedMode: mode }),
      processStoreRedemption: () => storeGate.promise,
    });

    coordinator.resetSession({
      snapshot: buildSnapshot({
        availableCredits: 3,
        balances: { officialPoints: 150, redeemablePoints: cost + 100 },
      }),
    });

    const gameLaunch = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(gameLaunch.ok).toBe(true);
    if (!gameLaunch.ok) return;

    // Start async Store redemption
    const storePromise = coordinator.redeemStoreReward(reward, "redeemable-points");

    // Settle game while Store call is still in flight (+120 Official, +120 Redeemable)
    const settled = coordinator.completeGameAttempt(gameLaunch.attemptId, 120, "Rune Pulse");
    expect(settled.ok).toBe(true);
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 270,
      redeemablePoints: cost + 220,
    });

    // Resolve Store call with pre-settlement snapshot mock item; coordinator must apply delta onto LIVE state
    storeGate.resolve({
      status: "success",
      message: "OK",
      updatedRedeemablePoints: 100,
      newInventoryItem: {
        id: "inv-interleaved-1",
        rewardId: reward.id,
        title: reward.title,
        category: reward.inventoryCategory,
        statusLabel: "Redeemed (Mock)",
        acquisitionMethod: "redeemable-points",
        acquiredAtLabel: "Just now (Mock)",
      },
    });

    const storeOutcome = await storePromise;
    expect(storeOutcome.result.status).toBe("success");
    expect(storeOutcome.result.updatedRedeemablePoints).toBe(220);
    // Both Official earn (+120) and Redeemable (+120 - cost) must be preserved
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 270,
      redeemablePoints: 220,
    });
    expect(coordinator.getState().attempts).toHaveLength(1);
    expect(coordinator.getState().attempts[0]?.status).toBe("completed");
  });

  it("drops stale async launches and Store redemptions across preset switching and clears state on logout", async () => {
    const authGate = createDeferred<{ grantedMode: "credited" | "decorative" }>();
    const storeGate = createDeferred<StorePurchaseResult>();
    const reward = STORE_REWARD_CATALOGUE.find((item) => item.redeemableCost !== null)!;

    const coordinator = createSessionCoordinator({
      authorizeLaunch: () => authGate.promise,
      processStoreRedemption: () => storeGate.promise,
    });

    // Switch preset mid-launch -> old async launch must not charge new preset
    coordinator.resetSession({ snapshot: DEV_PRESETS["level-3-active"].snapshot });
    const pendingLaunch = coordinator.launchGameAttempt("tower-stack", "credited");

    coordinator.resetSession({ snapshot: DEV_PRESETS["level-6-uncapped"].snapshot });
    authGate.resolve({ grantedMode: "credited" });

    const staleLaunchResult = await pendingLaunch;
    expect(staleLaunchResult.ok).toBe(false);
    if (!staleLaunchResult.ok) {
      expect(staleLaunchResult.reason).toBe("stale-session");
    }
    expect(coordinator.getState().snapshot.availableCredits).toBe(
      DEV_PRESETS["level-6-uncapped"].snapshot.availableCredits,
    );
    expect(coordinator.getState().attempts).toHaveLength(0);

    // Switch preset/logout mid-Store await -> stale Store purchase must not mutate new session
    const pendingStore = coordinator.redeemStoreReward(reward, "redeemable-points");
    coordinator.resetSession({ snapshot: UNAUTHENTICATED_SESSION_SNAPSHOT });
    storeGate.resolve({
      status: "success",
      message: "OK",
      updatedRedeemablePoints: 10,
      newInventoryItem: {
        id: "inv-stale",
        rewardId: reward.id,
        title: reward.title,
        category: reward.inventoryCategory,
        statusLabel: "Redeemed (Mock)",
        acquisitionMethod: "redeemable-points",
        acquiredAtLabel: "Just now",
      },
    });
    const staleStore = await pendingStore;
    expect(staleStore.result.status).toBe("error");
    expect(staleStore.newInventoryItem).toBeUndefined();
    expect(coordinator.getState().snapshot.balances.redeemablePoints).toBe(0);
    expect(coordinator.getState().attempts).toHaveLength(0);
  });

  it("keeps QR level unlock and game completion synchronized in sequence", async () => {
    const coordinator = createSessionCoordinator({
      authorizeLaunch: async (mode) => ({ grantedMode: mode }),
      processStoreRedemption: simulateMockStoreRedemption,
    });

    coordinator.resetSession({
      snapshot: buildSnapshot({
        availableCredits: 3,
        balances: { officialPoints: 350, redeemablePoints: 100 },
        levelInfo: {
          currentLevel: 1,
          levelTitle: "Level 1",
          officialScoreCap: 500,
          remainingCapRoom: 150,
          isCapReached: false,
          isOfficialScoringUnlocked: true,
        },
      }),
    });

    // Reach Level 1 cap (500) via credited gameplay completion
    const run1 = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(run1.ok).toBe(true);
    if (!run1.ok) return;

    const comp1 = coordinator.completeGameAttempt(run1.attemptId, 200);
    expect(comp1.ok).toBe(true);
    expect(coordinator.getState().snapshot.balances.officialPoints).toBe(500);
    expect(coordinator.getState().snapshot.levelInfo.isCapReached).toBe(true);

    // Unlock Level 2 immediately using live synchronous state
    const unlock = coordinator.applyLevelUnlock(2);
    expect(unlock.applied).toBe(true);
    expect(coordinator.getState().snapshot.levelInfo).toEqual({
      currentLevel: 2,
      levelTitle: "Level 2",
      officialScoreCap: 1000,
      remainingCapRoom: 500,
      isCapReached: false,
      isOfficialScoringUnlocked: true,
    });
    // Balances and attempts preserved cleanly across unlock
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 500,
      redeemablePoints: 300,
    });
    expect(coordinator.getState().attempts).toHaveLength(1);
  });
});
