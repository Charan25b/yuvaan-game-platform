import { describe, expect, it } from "vitest";
import { simulateMockStoreRedemption } from "@/mock-data/mockClient";
import { createSessionCoordinator } from "@/mock-data/sessionCoordinator";
import { UNAUTHENTICATED_SESSION_SNAPSHOT } from "@/mock-data/sessionDefaults";
import { getGameScoringConfig } from "@/mock-data/scoringEngine";
import {
  buildRunOutcomeView,
  canAcceptStageGameOver,
  canAcceptStageTerminalCallback,
  getArenaGamesForPlayer,
  getPlayableGameAdapter,
  getPlayableGameMeta,
  sanitizeStageErrorReason,
  STAGE_FAILURE_USER_COPY,
} from "@/services/gamesService";
import type { GlobalLevel, PlayerSessionSnapshot } from "@/types/platform";

function buildPlayerSnapshot(
  overrides: Partial<PlayerSessionSnapshot> = {},
): PlayerSessionSnapshot {
  const level: GlobalLevel = overrides.levelInfo?.currentLevel ?? 2;
  const officialPoints = overrides.balances?.officialPoints ?? 500;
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
      id: "stu-play-1",
      handle: "play_tester",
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
      redeemablePoints: 100,
      ...overrides.balances,
    },
    availableCredits: 4,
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

function createHarness() {
  return createSessionCoordinator({
    authorizeLaunch: async (mode) => ({ grantedMode: mode }),
    processStoreRedemption: simulateMockStoreRedemption,
  });
}

describe("Gameplay & PostGameResults integration via gamesService", () => {
  it("creates credited and decorative attempts with unique IDs across plays and Play Again", async () => {
    const coordinator = createHarness();
    coordinator.resetSession({
      snapshot: buildPlayerSnapshot({
        availableCredits: 3,
        balances: { officialPoints: 200, redeemablePoints: 50 },
      }),
    });

    // Run 1: Credited
    const play1 = await coordinator.launchGameAttempt("tower-stack", "credited");
    expect(play1.ok).toBe(true);
    if (!play1.ok) return;
    expect(play1.snapshot.availableCredits).toBe(2);

    const comp1 = coordinator.completeGameAttempt(play1.attemptId, 240, "Citadel Stack");
    expect(comp1.ok).toBe(true);
    if (!comp1.ok) return;

    const view1 = buildRunOutcomeView(comp1.record, comp1.snapshot);
    expect(view1.runMode).toBe("credited");
    expect(view1.rawRunScore).toBe(240);
    expect(view1.officialPointsAwarded).toBe(240);
    expect(view1.redeemablePointsAwarded).toBe(240);
    expect(view1.updatedOfficialBalance).toBe(440);
    expect(view1.updatedRedeemableBalance).toBe(290);
    expect(view1.remainingCapRoom).toBe(560);
    expect(view1.isCapReached).toBe(false);
    expect(view1.creditsRemainingAfterRun).toBe(2);
    expect(view1.officialDetail).not.toContain("[OPEN DECISION]");
    expect(view1.redeemableDetail).not.toContain("[OPEN DECISION]");

    // Play Again: Credited -> must receive a distinct new attemptId and deduct 1 more credit
    const play2 = await coordinator.launchGameAttempt("tower-stack", "credited");
    expect(play2.ok).toBe(true);
    if (!play2.ok) return;
    expect(play2.attemptId).not.toBe(play1.attemptId);
    expect(play2.snapshot.availableCredits).toBe(1);

    // Decorative play creates a separate attempt without deducting credits
    const play3 = await coordinator.launchGameAttempt("tower-stack", "decorative");
    expect(play3.ok).toBe(true);
    if (!play3.ok) return;
    expect(play3.attemptId).not.toBe(play2.attemptId);
    expect(play3.record.creditConsumed).toBe(false);
    expect(play3.snapshot.availableCredits).toBe(1);
  });

  it("blocks unauthenticated and zero-credit launches with zero attempts created", async () => {
    const coordinator = createHarness();
    coordinator.resetSession({ snapshot: UNAUTHENTICATED_SESSION_SNAPSHOT });

    const guestAttempt = await coordinator.launchGameAttempt("quick-tap", "decorative");
    expect(guestAttempt.ok).toBe(false);
    expect(coordinator.getState().attempts).toHaveLength(0);

    coordinator.resetSession({
      snapshot: buildPlayerSnapshot({ availableCredits: 0 }),
    });
    const noCredits = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(noCredits.ok).toBe(false);
    expect(coordinator.getState().attempts).toHaveLength(0);
    expect(coordinator.getState().snapshot.availableCredits).toBe(0);
  });

  it("renders Level 0, cap-clamped, Level 6 uncapped, decorative, and zero-score outcomes accurately", async () => {
    const coordinator = createHarness();

    // 1. Level 0 credited: 0 Official, full Redeemable, needs Level 0 QR scan for Level 1
    coordinator.resetSession({
      snapshot: buildPlayerSnapshot({
        balances: { officialPoints: 0, redeemablePoints: 25 },
        levelInfo: {
          currentLevel: 0,
          levelTitle: "Level 0",
          officialScoreCap: 0,
          remainingCapRoom: 0,
          isCapReached: false,
          isOfficialScoringUnlocked: false,
        },
      }),
    });
    const l0Launch = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(l0Launch.ok).toBe(true);
    if (!l0Launch.ok) return;
    const l0Comp = coordinator.completeGameAttempt(l0Launch.attemptId, 180, "Rune Pulse");
    expect(l0Comp.ok).toBe(true);
    if (!l0Comp.ok) return;
    const l0View = buildRunOutcomeView(l0Comp.record, l0Comp.snapshot);
    expect(l0View.officialOutcome).toBe("qr-locked");
    expect(l0View.officialPointsAwarded).toBe(0);
    expect(l0View.redeemablePointsAwarded).toBe(180);
    expect(l0View.updatedRedeemableBalance).toBe(205);
    expect(l0View.needsQrScan).toBe(true);
    expect(l0View.nextQrLevel).toBe(0);

    // 2. Partial cap clamping: capped Official, full Redeemable
    coordinator.resetSession({
      snapshot: buildPlayerSnapshot({
        balances: { officialPoints: 900, redeemablePoints: 50 },
        levelInfo: {
          currentLevel: 2,
          levelTitle: "Level 2",
          officialScoreCap: 1000,
          remainingCapRoom: 100,
          isCapReached: false,
          isOfficialScoringUnlocked: true,
        },
      }),
    });
    const clampLaunch = await coordinator.launchGameAttempt("sky-dash", "credited");
    expect(clampLaunch.ok).toBe(true);
    if (!clampLaunch.ok) return;
    const clampComp = coordinator.completeGameAttempt(clampLaunch.attemptId, 320, "Skyline Glide");
    expect(clampComp.ok).toBe(true);
    if (!clampComp.ok) return;
    const clampView = buildRunOutcomeView(clampComp.record, clampComp.snapshot);
    expect(clampView.officialOutcome).toBe("partially-clamped");
    expect(clampView.officialPointsAwarded).toBe(100);
    expect(clampView.updatedOfficialBalance).toBe(1000);
    expect(clampView.remainingCapRoom).toBe(0);
    expect(clampView.isCapReached).toBe(true);
    expect(clampView.redeemablePointsAwarded).toBe(320);
    expect(clampView.updatedRedeemableBalance).toBe(370);
    expect(clampView.needsQrScan).toBe(true);
    expect(clampView.nextQrLevel).toBe(2);

    // 3. Zero-score credited attempt & decorative attempt
    coordinator.resetSession({
      snapshot: buildPlayerSnapshot({
        balances: { officialPoints: 300, redeemablePoints: 100 },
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
    const zeroCredLaunch = await coordinator.launchGameAttempt("tower-stack", "credited");
    expect(zeroCredLaunch.ok).toBe(true);
    if (!zeroCredLaunch.ok) return;
    const zeroCredComp = coordinator.completeGameAttempt(zeroCredLaunch.attemptId, 0);
    expect(zeroCredComp.ok).toBe(true);
    if (!zeroCredComp.ok) return;
    const zeroCredView = buildRunOutcomeView(zeroCredComp.record, zeroCredComp.snapshot);
    expect(zeroCredView.rawRunScore).toBe(0);
    expect(zeroCredView.officialPointsAwarded).toBe(0);
    expect(zeroCredView.redeemablePointsAwarded).toBe(0);
    expect(zeroCredView.officialScoreCap).toBeNull();
    expect(zeroCredView.officialDetail).toContain("Level 6 Uncapped");

    const decLaunch = await coordinator.launchGameAttempt("tower-stack", "decorative");
    expect(decLaunch.ok).toBe(true);
    if (!decLaunch.ok) return;
    const decComp = coordinator.completeGameAttempt(decLaunch.attemptId, 525);
    expect(decComp.ok).toBe(true);
    if (!decComp.ok) return;
    const decView = buildRunOutcomeView(decComp.record, decComp.snapshot);
    expect(decView.officialOutcome).toBe("decorative");
    expect(decView.showcaseScore).toBe(525);
    expect(decView.officialPointsAwarded).toBe(0);
    expect(decView.redeemablePointsAwarded).toBe(0);
    expect(decView.decorativeStatusLabel).toBe("525 Showcase Score");
    expect(decView.updatedOfficialBalance).toBe(300);
    expect(decView.updatedRedeemableBalance).toBe(100);
  });

  it("uses committed completion snapshot rather than stale pre-settlement closures", async () => {
    const coordinator = createHarness();
    const preRunSnapshot = buildPlayerSnapshot({
      availableCredits: 2,
      balances: { officialPoints: 100, redeemablePoints: 50 },
      levelInfo: {
        currentLevel: 1,
        levelTitle: "Level 1",
        officialScoreCap: 500,
        remainingCapRoom: 400,
        isCapReached: false,
        isOfficialScoringUnlocked: true,
      },
    });
    coordinator.resetSession({ snapshot: preRunSnapshot });

    const launched = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;

    const settled = coordinator.completeGameAttempt(launched.attemptId, 200);
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;

    // Even if an old closure still holds preRunSnapshot (official=100, redeemable=50, credits=2),
    // passing settlement.record + settlement.snapshot must yield committed post-settlement data.
    const view = buildRunOutcomeView(settled.record, settled.snapshot);
    expect(preRunSnapshot.balances.officialPoints).toBe(100);
    expect(view.updatedOfficialBalance).toBe(300);
    expect(view.updatedRedeemableBalance).toBe(250);
    expect(view.remainingCapRoom).toBe(200);
    expect(view.creditsRemainingAfterRun).toBe(1);
  });

  it("blocks duplicate completions and late callbacks from superseded previous runs", async () => {
    // Late callback from Run 1 ("att-1") arriving after Run 2 ("att-2") starts must reject at UI guard
    expect(
      canAcceptStageGameOver({
        callbackRunId: 1,
        callbackAttemptId: "att-1",
        activeRunId: 2,
        activeAttemptId: "att-2",
        completedRunIds: new Set(),
        retiredAttemptIds: new Set(["att-1"]),
      }),
    ).toBe(false);

    // Duplicate on same runId after completion must reject
    expect(
      canAcceptStageGameOver({
        callbackRunId: 2,
        callbackAttemptId: "att-2",
        activeRunId: 2,
        activeAttemptId: "att-2",
        completedRunIds: new Set([2]),
        retiredAttemptIds: new Set(),
      }),
    ).toBe(false);

    // Valid active run callback passes UI guard
    expect(
      canAcceptStageGameOver({
        callbackRunId: 2,
        callbackAttemptId: "att-2",
        activeRunId: 2,
        activeAttemptId: "att-2",
        completedRunIds: new Set([1]),
        retiredAttemptIds: new Set(["att-1"]),
      }),
    ).toBe(true);

    // Coordinator-level duplicate completion never double-awards
    const coordinator = createHarness();
    coordinator.resetSession({
      snapshot: buildPlayerSnapshot({
        balances: { officialPoints: 100, redeemablePoints: 100 },
      }),
    });
    const launched = await coordinator.launchGameAttempt("sky-dash", "credited");
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;

    const firstComp = coordinator.completeGameAttempt(launched.attemptId, 150);
    expect(firstComp.ok).toBe(true);
    const secondComp = coordinator.completeGameAttempt(launched.attemptId, 150);
    expect(secondComp.ok).toBe(false);
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 250,
      redeemablePoints: 250,
    });
  });
});

describe("Phase 3.17.2E — abandonment, runtime/timeout failure, retry, and guest blocking", () => {
  it("abandons credited and decorative attempts with zero rewards, no credit refund, and unchanged stats", async () => {
    const coordinator = createHarness();
    coordinator.resetSession({
      snapshot: buildPlayerSnapshot({
        availableCredits: 3,
        balances: { officialPoints: 300, redeemablePoints: 150 },
      }),
    });

    // Credited attempt abandoned mid-game: credit deducted at launch stays spent
    const creditedLaunch = await coordinator.launchGameAttempt("tower-stack", "credited");
    expect(creditedLaunch.ok).toBe(true);
    if (!creditedLaunch.ok) return;
    expect(coordinator.getState().snapshot.availableCredits).toBe(2);

    const creditedAbandon = coordinator.abandonGameAttempt(creditedLaunch.attemptId);
    expect(creditedAbandon.ok).toBe(true);
    if (!creditedAbandon.ok) return;
    expect(creditedAbandon.record.status).toBe("abandoned");
    expect(creditedAbandon.record.creditConsumed).toBe(true);
    expect(creditedAbandon.record.rawScore).toBeNull();
    expect(creditedAbandon.record.officialPointsAwarded).toBe(0);
    expect(creditedAbandon.record.redeemablePointsAwarded).toBe(0);
    expect(creditedAbandon.record.showcaseScore).toBe(0);
    expect(coordinator.getState().snapshot.availableCredits).toBe(2);
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 300,
      redeemablePoints: 150,
    });
    expect(coordinator.getState().gameStatsBySlug).toEqual({});

    // Decorative attempt abandoned mid-game: no credit change, no awards, no stats
    const decorativeLaunch = await coordinator.launchGameAttempt("quick-tap", "decorative");
    expect(decorativeLaunch.ok).toBe(true);
    if (!decorativeLaunch.ok) return;

    const decorativeAbandon = coordinator.abandonGameAttempt(decorativeLaunch.attemptId);
    expect(decorativeAbandon.ok).toBe(true);
    if (!decorativeAbandon.ok) return;
    expect(decorativeAbandon.record.status).toBe("abandoned");
    expect(decorativeAbandon.record.creditConsumed).toBe(false);
    expect(coordinator.getState().snapshot.availableCredits).toBe(2);
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 300,
      redeemablePoints: 150,
    });
    expect(coordinator.getState().gameStatsBySlug).toEqual({});
  });

  it("fails credited attempts on runtime error or init timeout without refunding credits or awarding points, and scrubs stack traces", async () => {
    // Sanitizer scrubs stack traces & TypeError internals cleanly
    expect(
      sanitizeStageErrorReason(
        "TypeError: Cannot read properties of undefined\n    at MockSandboxAdapter (/src/games/mock-sandbox/MockSandboxAdapter.tsx:42:11)",
      ),
    ).toBe("Stage runtime execution error.");
    expect(sanitizeStageErrorReason("   ")).toBe("Stage runtime execution error.");
    expect(STAGE_FAILURE_USER_COPY.runtimeError).not.toContain("TypeError");

    const coordinator = createHarness();
    coordinator.resetSession({
      snapshot: buildPlayerSnapshot({
        availableCredits: 3,
        balances: { officialPoints: 400, redeemablePoints: 120 },
      }),
    });

    // 1. Runtime error settlement
    const errLaunch = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(errLaunch.ok).toBe(true);
    if (!errLaunch.ok) return;
    expect(coordinator.getState().snapshot.availableCredits).toBe(2);

    const runtimeFail = coordinator.failGameAttempt(
      errLaunch.attemptId,
      sanitizeStageErrorReason("RuntimeError: Canvas lost at C:\\app\\stage.ts:10"),
    );
    expect(runtimeFail.ok).toBe(true);
    if (!runtimeFail.ok) return;
    expect(runtimeFail.record.status).toBe("error");
    expect(runtimeFail.record.rawScore).toBeNull();
    expect(runtimeFail.record.officialPointsAwarded).toBe(0);
    expect(runtimeFail.record.redeemablePointsAwarded).toBe(0);
    expect(runtimeFail.record.showcaseScore).toBe(0);
    expect(coordinator.getState().snapshot.availableCredits).toBe(2);
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 400,
      redeemablePoints: 120,
    });

    // 2. Initialization timeout settlement
    const timeoutLaunch = await coordinator.launchGameAttempt("sky-dash", "credited");
    expect(timeoutLaunch.ok).toBe(true);
    if (!timeoutLaunch.ok) return;
    expect(coordinator.getState().snapshot.availableCredits).toBe(1);

    const timeoutFail = coordinator.failGameAttempt(
      timeoutLaunch.attemptId,
      "Gameplay initialization timed out.",
    );
    expect(timeoutFail.ok).toBe(true);
    if (!timeoutFail.ok) return;
    expect(timeoutFail.record.status).toBe("error");
    expect(timeoutFail.record.errorMessage).toBe("Gameplay initialization timed out.");
    expect(coordinator.getState().snapshot.availableCredits).toBe(1);
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 400,
      redeemablePoints: 120,
    });
  });

  it("creates a fresh attempt ID and charges another credit on credited retry, then falls back to decorative retry when credits reach zero", async () => {
    const coordinator = createHarness();
    coordinator.resetSession({
      snapshot: buildPlayerSnapshot({
        availableCredits: 2,
        balances: { officialPoints: 200, redeemablePoints: 100 },
      }),
    });

    // Attempt 1 fails (credits: 2 -> 1)
    const launch1 = await coordinator.launchGameAttempt("tower-stack", "credited");
    expect(launch1.ok).toBe(true);
    if (!launch1.ok) return;
    const fail1 = coordinator.failGameAttempt(launch1.attemptId, "Stage timeout");
    expect(fail1.ok).toBe(true);
    expect(coordinator.getState().snapshot.availableCredits).toBe(1);

    // Retry Attempt 2 while credited (credits: 1 -> 0, new attemptId)
    const retryLaunch2 = await coordinator.launchGameAttempt("tower-stack", "credited");
    expect(retryLaunch2.ok).toBe(true);
    if (!retryLaunch2.ok) return;
    expect(retryLaunch2.attemptId).not.toBe(launch1.attemptId);
    expect(coordinator.getState().snapshot.availableCredits).toBe(0);

    // Attempt 2 fails with runtime error (credits stay 0)
    const fail2 = coordinator.failGameAttempt(retryLaunch2.attemptId, "Runtime error");
    expect(fail2.ok).toBe(true);
    expect(coordinator.getState().snapshot.availableCredits).toBe(0);

    // Zero-credit credited launch is rejected; zero-credit retry falls back to decorative
    const blockedCreditedRetry = await coordinator.launchGameAttempt("tower-stack", "credited");
    expect(blockedCreditedRetry.ok).toBe(false);

    const decorativeRetry3 = await coordinator.launchGameAttempt("tower-stack", "decorative");
    expect(decorativeRetry3.ok).toBe(true);
    if (!decorativeRetry3.ok) return;
    expect(decorativeRetry3.attemptId).not.toBe(retryLaunch2.attemptId);
    expect(decorativeRetry3.record.creditConsumed).toBe(false);

    const decorativeComp = coordinator.completeGameAttempt(decorativeRetry3.attemptId, 325);
    expect(decorativeComp.ok).toBe(true);
    if (!decorativeComp.ok) return;
    expect(decorativeComp.record.showcaseScore).toBe(325);
    expect(decorativeComp.record.officialPointsAwarded).toBe(0);
    expect(decorativeComp.record.redeemablePointsAwarded).toBe(0);
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 200,
      redeemablePoints: 100,
    });
  });

  it("blocks guests from launching, restarting, retrying, or replaying in both credited and decorative modes", async () => {
    const coordinator = createHarness();
    coordinator.resetSession({ snapshot: UNAUTHENTICATED_SESSION_SNAPSHOT });

    for (const slug of ["tower-stack", "quick-tap", "sky-dash"]) {
      const credited = await coordinator.launchGameAttempt(slug, "credited");
      expect(credited.ok).toBe(false);
      if (!credited.ok) {
        expect(credited.reason).toBe("unauthenticated");
      }

      const decorative = await coordinator.launchGameAttempt(slug, "decorative");
      expect(decorative.ok).toBe(false);
      if (!decorative.ok) {
        expect(decorative.reason).toBe("unauthenticated");
      }
    }

    expect(coordinator.getState().attempts).toHaveLength(0);
  });

  it("keeps completed attempts immune to late abandon and blocks duplicate/stale failure and abandon callbacks", async () => {
    const coordinator = createHarness();
    coordinator.resetSession({
      snapshot: buildPlayerSnapshot({
        availableCredits: 4,
        balances: { officialPoints: 100, redeemablePoints: 50 },
      }),
    });

    // Completion followed by late abandon must NOT overwrite completed state
    const launchComp = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(launchComp.ok).toBe(true);
    if (!launchComp.ok) return;
    const comp = coordinator.completeGameAttempt(launchComp.attemptId, 200);
    expect(comp.ok).toBe(true);

    const lateAbandon = coordinator.abandonGameAttempt(launchComp.attemptId);
    expect(lateAbandon.ok).toBe(false);
    if (!lateAbandon.ok) {
      expect(lateAbandon.reason).toBe("attempt-already-settled");
      expect(lateAbandon.existingStatus).toBe("completed");
    }
    const lateFail = coordinator.failGameAttempt(launchComp.attemptId, "Late timeout");
    expect(lateFail.ok).toBe(false);
    expect(coordinator.getState().attempts[0]?.status).toBe("completed");
    expect(coordinator.getState().snapshot.balances).toEqual({
      officialPoints: 300,
      redeemablePoints: 250,
    });

    // Duplicate failure / abandon callbacks are harmless & never change state
    const launchFail = await coordinator.launchGameAttempt("sky-dash", "credited");
    expect(launchFail.ok).toBe(true);
    if (!launchFail.ok) return;
    const f1 = coordinator.failGameAttempt(launchFail.attemptId, "Stage crashed");
    expect(f1.ok).toBe(true);
    const f2 = coordinator.failGameAttempt(launchFail.attemptId, "Duplicate crash");
    expect(f2.ok).toBe(false);
    if (!f2.ok) {
      expect(f2.reason).toBe("attempt-already-settled");
      expect(f2.existingStatus).toBe("error");
    }
    const abAfterFail = coordinator.abandonGameAttempt(launchFail.attemptId);
    expect(abAfterFail.ok).toBe(false);

    // Duplicate abandon is harmless
    const launchAb = await coordinator.launchGameAttempt("tower-stack", "credited");
    expect(launchAb.ok).toBe(true);
    if (!launchAb.ok) return;
    expect(coordinator.abandonGameAttempt(launchAb.attemptId).ok).toBe(true);
    const ab2 = coordinator.abandonGameAttempt(launchAb.attemptId);
    expect(ab2.ok).toBe(false);
    if (!ab2.ok) {
      expect(ab2.reason).toBe("attempt-already-settled");
      expect(ab2.existingStatus).toBe("abandoned");
    }

    // Old stage runtime error or timeout callbacks after restart cannot hit new run
    expect(
      canAcceptStageTerminalCallback({
        callbackRunId: 1,
        callbackAttemptId: launchFail.attemptId,
        activeRunId: 4,
        activeAttemptId: "att-fresh-4",
        completedRunIds: new Set(),
        retiredAttemptIds: new Set([launchFail.attemptId]),
      }),
    ).toBe(false);
  });

  it("maps every configured Arena slug to valid metadata, adapter, and scoring config while keeping decorative outcomes free of QR prompts", async () => {
    const stats = {
      "tower-stack": {
        personalBestScore: 760,
        runsLogged: 3,
        creditedRuns: 2,
        decorativeRuns: 1,
      },
    };
    const guestGames = getArenaGamesForPlayer(false, stats);
    const authGames = getArenaGamesForPlayer(true, stats);

    expect(guestGames.map((g) => g.slug)).toEqual(["tower-stack", "quick-tap", "sky-dash"]);
    expect(guestGames.every((g) => g.personalBestScore === null)).toBe(true);
    expect(authGames.find((g) => g.slug === "tower-stack")?.personalBestScore).toBe(760);

    for (const game of authGames) {
      const meta = getPlayableGameMeta(game.slug);
      const adapter = getPlayableGameAdapter(game.slug);
      const config = getGameScoringConfig(game.slug);
      expect(meta?.title).toBe(game.title);
      expect(adapter.slug).toBe(game.slug);
      expect(adapter.initTimeoutMs).toBeGreaterThan(0);
      expect(config.slug).toBe(game.slug);
    }
    expect(getPlayableGameMeta("invalid-game-slug")).toBeNull();

    // Decorative runs at Level 0 or cap-reached must NOT trigger QR scan prompts
    const coordinator = createHarness();
    for (const level of [0, 3] as const) {
      coordinator.resetSession({
        snapshot: buildPlayerSnapshot({
          availableCredits: 0,
          balances: { officialPoints: level === 0 ? 0 : 1500, redeemablePoints: 100 },
          levelInfo: {
            currentLevel: level,
            levelTitle: `Level ${level}`,
            officialScoreCap: level === 0 ? 0 : 1500,
            remainingCapRoom: 0,
            isCapReached: level === 3,
            isOfficialScoringUnlocked: level > 0,
          },
        }),
      });
      const launched = await coordinator.launchGameAttempt("sky-dash", "decorative");
      expect(launched.ok).toBe(true);
      if (!launched.ok) return;
      const comp = coordinator.completeGameAttempt(launched.attemptId, 410, "Skyline Glide");
      expect(comp.ok).toBe(true);
      if (!comp.ok) return;

      const view = buildRunOutcomeView(comp.record, comp.snapshot);
      expect(view.runMode).toBe("decorative");
      expect(view.needsQrScan).toBe(false);
      expect(view.nextQrLevel).toBeNull();
      expect(view.officialPointsAwarded).toBe(0);
      expect(view.redeemablePointsAwarded).toBe(0);
      expect(view.showcaseScore).toBe(410);
    }
  });
});
