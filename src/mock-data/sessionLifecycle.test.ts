import { describe, expect, it } from "vitest";
import {
  abandonLaunchedAttempt,
  completeLaunchedAttempt,
  failLaunchedAttempt,
  launchAttempt,
  type SessionLifecycleState,
} from "@/mock-data/sessionLifecycle";
import type { GameRunMode, GameScoringConfig, GlobalLevel, PlayerSessionSnapshot } from "@/types/platform";

function buildAuthSnapshot(overrides: Partial<PlayerSessionSnapshot> = {}): PlayerSessionSnapshot {
  const level: GlobalLevel = overrides.levelInfo?.currentLevel ?? 2;
  const officialPoints = overrides.balances?.officialPoints ?? 600;
  const levelCaps: Record<GlobalLevel, number | null> = {
    0: 0,
    1: 500,
    2: 1000,
    3: 1500,
    4: 2000,
    5: 3000,
    6: null,
  };
  const cap = levelCaps[level];

  return {
    isAuthenticated: true,
    hasCompletedOnboarding: true,
    player: {
      id: "stu-test-1",
      handle: "cipher_knight",
      displayName: "Player 18",
      avatarSrc: "/assets/avatar-adventurer.svg",
      characterId: "kaelen",
      characterName: "Character A",
      factionId: "ember-forge",
      factionName: "Team 1",
      individualRank: 18,
      factionContributionPoints: 1120,
      email: "cipher@iiitg.ac.in",
    },
    balances: {
      officialPoints,
      redeemablePoints: 200,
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

function buildInitialState(
  snapshot: PlayerSessionSnapshot = buildAuthSnapshot(),
  overrides: Partial<SessionLifecycleState> = {},
): SessionLifecycleState {
  return {
    snapshot,
    attempts: [],
    gameStatsBySlug: {
      "sky-dash": {
        personalBestScore: 510,
        runsLogged: 2,
        creditedRuns: 2,
        decorativeRuns: 0,
      },
    },
    recentActivity: [
      {
        id: "act-existing-1",
        category: "qr",
        title: "Level 2 Campus QR Unlocked",
        detail: "Existing activity item",
        timeLabel: "10m ago",
      },
    ],
    ...overrides,
  };
}

describe("launchAttempt", () => {
  it("authorizes an authenticated credited launch, deducts exactly 1 credit, and stores a launched record with scoring snapshot", () => {
    const initial = buildInitialState(buildAuthSnapshot({ availableCredits: 4 }));

    const res = launchAttempt(initial, {
      attemptId: "att-1",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T10:00:00.000Z",
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.state.snapshot.availableCredits).toBe(3);
    expect(res.state.attempts).toHaveLength(1);
    expect(res.record).toEqual({
      attemptId: "att-1",
      gameSlug: "quick-tap",
      runMode: "credited",
      status: "launched",
      creditConsumed: true,
      scoringConfigSnapshot: {
        slug: "quick-tap",
        officialRate: { numerator: 1, denominator: 1 },
        redeemableRate: { numerator: 1, denominator: 1 },
      },
      rawScore: null,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: 0,
      startedAt: "2027-01-10T10:00:00.000Z",
      endedAt: null,
    });
    // Caller input remains unmutated
    expect(initial.snapshot.availableCredits).toBe(4);
    expect(initial.attempts).toHaveLength(0);
  });

  it("allows an authenticated decorative launch without consuming credits (even with 0 credits)", () => {
    const initial = buildInitialState(buildAuthSnapshot({ availableCredits: 0 }));

    const res = launchAttempt(initial, {
      attemptId: "att-dec-1",
      gameSlug: "tower-stack",
      runMode: "decorative",
      startedAt: "2027-01-10T10:05:00.000Z",
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.state.snapshot.availableCredits).toBe(0);
    expect(res.record.creditConsumed).toBe(false);
    expect(res.record.status).toBe("launched");
    expect(res.record.runMode).toBe("decorative");
    expect(res.record.endedAt).toBeNull();
  });

  it("rejects guest launches for both credited and decorative modes without creating attempts", () => {
    const guestState = buildInitialState(
      buildAuthSnapshot({
        isAuthenticated: false,
        player: null,
        availableCredits: 3,
      }),
    );

    const creditedRes = launchAttempt(guestState, {
      attemptId: "att-g-1",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T10:10:00.000Z",
    });
    expect(creditedRes.ok).toBe(false);
    if (!creditedRes.ok) {
      expect(creditedRes.reason).toBe("unauthenticated");
    }
    expect(creditedRes.state).toBe(guestState);

    const decorativeRes = launchAttempt(guestState, {
      attemptId: "att-g-2",
      gameSlug: "quick-tap",
      runMode: "decorative",
      startedAt: "2027-01-10T10:10:00.000Z",
    });
    expect(decorativeRes.ok).toBe(false);
    if (!decorativeRes.ok) {
      expect(decorativeRes.reason).toBe("unauthenticated");
    }
    expect(decorativeRes.state.attempts).toHaveLength(0);
  });

  it("rejects credited launch when availableCredits is 0 and rejects unknown games, invalid modes, and duplicate attemptIds", () => {
    const zeroCreditState = buildInitialState(buildAuthSnapshot({ availableCredits: 0 }));
    const zeroCredRes = launchAttempt(zeroCreditState, {
      attemptId: "att-zc",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T10:11:00.000Z",
    });
    expect(zeroCredRes.ok).toBe(false);
    if (!zeroCredRes.ok) {
      expect(zeroCredRes.reason).toBe("insufficient-credits");
    }
    expect(zeroCredRes.state.attempts).toHaveLength(0);

    const authState = buildInitialState();
    const badGameRes = launchAttempt(authState, {
      attemptId: "att-bg",
      gameSlug: "missing-game",
      runMode: "credited",
      startedAt: "2027-01-10T10:11:00.000Z",
    });
    expect(badGameRes.ok).toBe(false);
    if (!badGameRes.ok) {
      expect(badGameRes.reason).toBe("unknown-game");
    }

    const badModeRes = launchAttempt(authState, {
      attemptId: "att-bm",
      gameSlug: "quick-tap",
      runMode: "practice" as unknown as GameRunMode,
      startedAt: "2027-01-10T10:11:00.000Z",
    });
    expect(badModeRes.ok).toBe(false);
    if (!badModeRes.ok) {
      expect(badModeRes.reason).toBe("invalid-run-mode");
    }

    const first = launchAttempt(authState, {
      attemptId: "att-dup",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T10:11:00.000Z",
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const dupIdRes = launchAttempt(first.state, {
      attemptId: "att-dup",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T10:12:00.000Z",
    });
    expect(dupIdRes.ok).toBe(false);
    if (!dupIdRes.ok) {
      expect(dupIdRes.reason).toBe("duplicate-attempt-id");
    }
    expect(dupIdRes.state.snapshot.availableCredits).toBe(3);
  });
});

describe("completeLaunchedAttempt — scoring, snapshot immutability, caps & stats", () => {
  it("uses the launch-time scoringConfigSnapshot even if external configuration changes before settlement", () => {
    const customLaunchRates: Record<string, GameScoringConfig> = {
      "quick-tap": {
        slug: "quick-tap",
        officialRate: { numerator: 2, denominator: 1 },
        redeemableRate: { numerator: 3, denominator: 2 },
      },
    };
    const initial = buildInitialState(
      buildAuthSnapshot({
        availableCredits: 2,
        balances: { officialPoints: 100, redeemablePoints: 50 },
        levelInfo: {
          currentLevel: 2,
          levelTitle: "Level 2",
          officialScoreCap: 1000,
          remainingCapRoom: 900,
          isCapReached: false,
          isOfficialScoringUnlocked: true,
        },
      }),
    );

    const launched = launchAttempt(
      initial,
      {
        attemptId: "att-snap",
        gameSlug: "quick-tap",
        runMode: "credited",
        startedAt: "2027-01-10T10:20:00.000Z",
      },
      customLaunchRates,
    );
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;

    // Mutate caller's config map after launch; stored snapshot must remain frozen to 2:1 & 3:2.
    customLaunchRates["quick-tap"] = {
      slug: "quick-tap",
      officialRate: { numerator: 1, denominator: 10 },
      redeemableRate: { numerator: 1, denominator: 10 },
    };

    const settled = completeLaunchedAttempt(launched.state, {
      attemptId: "att-snap",
      rawScore: 101,
      endedAt: "2027-01-10T10:21:00.000Z",
      activityId: "act-snap",
    });

    expect(settled.ok).toBe(true);
    if (!settled.ok) return;

    // 101 * 2/1 = 202 official; floor(101 * 3/2) = 151 redeemable
    expect(settled.record.officialPointsAwarded).toBe(202);
    expect(settled.record.redeemablePointsAwarded).toBe(151);
    expect(settled.state.snapshot.balances.officialPoints).toBe(302);
    expect(settled.state.snapshot.balances.redeemablePoints).toBe(201);
    expect(settled.record.scoringConfigSnapshot).toEqual({
      slug: "quick-tap",
      officialRate: { numerator: 2, denominator: 1 },
      redeemableRate: { numerator: 3, denominator: 2 },
    });
  });

  it("handles credited Level 0 completion: 0 Official Points, Redeemable Points awarded, cap metadata accurate", () => {
    const initial = buildInitialState(
      buildAuthSnapshot({
        balances: { officialPoints: 0, redeemablePoints: 40 },
        levelInfo: {
          currentLevel: 0,
          levelTitle: "Level 0",
          officialScoreCap: 0,
          remainingCapRoom: 0,
          isCapReached: false,
          isOfficialScoringUnlocked: false,
        },
      }),
    );

    const launched = launchAttempt(initial, {
      attemptId: "att-l0",
      gameSlug: "tower-stack",
      runMode: "credited",
      startedAt: "2027-01-10T10:30:00.000Z",
    });
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;

    const settled = completeLaunchedAttempt(launched.state, {
      attemptId: "att-l0",
      rawScore: 260,
      endedAt: "2027-01-10T10:31:00.000Z",
      activityId: "act-l0",
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;

    expect(settled.officialOutcome).toBe("qr-locked");
    expect(settled.record.officialPointsAwarded).toBe(0);
    expect(settled.record.redeemablePointsAwarded).toBe(260);
    expect(settled.record.showcaseScore).toBe(0);
    expect(settled.state.snapshot.balances).toEqual({
      officialPoints: 0,
      redeemablePoints: 300,
    });
    expect(settled.state.snapshot.levelInfo).toEqual({
      currentLevel: 0,
      levelTitle: "Level 0",
      officialScoreCap: 0,
      remainingCapRoom: 0,
      isCapReached: false,
      isOfficialScoringUnlocked: false,
    });
    expect(settled.state.gameStatsBySlug["tower-stack"]).toEqual({
      personalBestScore: 260,
      runsLogged: 1,
      creditedRuns: 1,
      decorativeRuns: 0,
    });
  });

  it("handles credited normal completion, partial cap clamping, already-capped completion, and Level 6 uncapped", () => {
    // 1. Normal completion under Level 1 cap
    const l1Launched = launchAttempt(
      buildInitialState(
        buildAuthSnapshot({
          balances: { officialPoints: 100, redeemablePoints: 20 },
          levelInfo: {
            currentLevel: 1,
            levelTitle: "Level 1",
            officialScoreCap: 500,
            remainingCapRoom: 400,
            isCapReached: false,
            isOfficialScoringUnlocked: true,
          },
        }),
      ),
      {
        attemptId: "att-l1-normal",
        gameSlug: "quick-tap",
        runMode: "credited",
        startedAt: "2027-01-10T10:40:00.000Z",
      },
    );
    expect(l1Launched.ok).toBe(true);
    if (!l1Launched.ok) return;

    const l1Settled = completeLaunchedAttempt(l1Launched.state, {
      attemptId: "att-l1-normal",
      rawScore: 250,
      endedAt: "2027-01-10T10:41:00.000Z",
      activityId: "act-l1-normal",
    });
    expect(l1Settled.ok).toBe(true);
    if (!l1Settled.ok) return;
    expect(l1Settled.officialOutcome).toBe("awarded-normal");
    expect(l1Settled.state.snapshot.balances).toEqual({
      officialPoints: 350,
      redeemablePoints: 270,
    });
    expect(l1Settled.state.snapshot.levelInfo).toEqual({
      currentLevel: 1,
      levelTitle: "Level 1",
      officialScoreCap: 500,
      remainingCapRoom: 150,
      isCapReached: false,
      isOfficialScoringUnlocked: true,
    });

    // 2. Partial cap clamping on second credited run (150 room left, rawScore 320 -> +150 Official, +320 Redeemable)
    const clampLaunched = launchAttempt(l1Settled.state, {
      attemptId: "att-l1-clamp",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T10:42:00.000Z",
    });
    expect(clampLaunched.ok).toBe(true);
    if (!clampLaunched.ok) return;

    const clampSettled = completeLaunchedAttempt(clampLaunched.state, {
      attemptId: "att-l1-clamp",
      rawScore: 320,
      endedAt: "2027-01-10T10:43:00.000Z",
      activityId: "act-l1-clamp",
    });
    expect(clampSettled.ok).toBe(true);
    if (!clampSettled.ok) return;
    expect(clampSettled.officialOutcome).toBe("partially-clamped");
    expect(clampSettled.record.officialPointsAwarded).toBe(150);
    expect(clampSettled.record.redeemablePointsAwarded).toBe(320);
    expect(clampSettled.state.snapshot.balances).toEqual({
      officialPoints: 500,
      redeemablePoints: 590,
    });
    expect(clampSettled.state.snapshot.levelInfo).toEqual({
      currentLevel: 1,
      levelTitle: "Level 1",
      officialScoreCap: 500,
      remainingCapRoom: 0,
      isCapReached: true,
      isOfficialScoringUnlocked: true,
    });

    // 3. Already-capped completion: 0 Official, full Redeemable still awarded
    const atCapLaunched = launchAttempt(clampSettled.state, {
      attemptId: "att-l1-capped",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T10:44:00.000Z",
    });
    expect(atCapLaunched.ok).toBe(true);
    if (!atCapLaunched.ok) return;

    const atCapSettled = completeLaunchedAttempt(atCapLaunched.state, {
      attemptId: "att-l1-capped",
      rawScore: 280,
      endedAt: "2027-01-10T10:45:00.000Z",
      activityId: "act-l1-capped",
    });
    expect(atCapSettled.ok).toBe(true);
    if (!atCapSettled.ok) return;
    expect(atCapSettled.officialOutcome).toBe("cap-already-reached");
    expect(atCapSettled.record.officialPointsAwarded).toBe(0);
    expect(atCapSettled.record.redeemablePointsAwarded).toBe(280);
    expect(atCapSettled.state.snapshot.balances).toEqual({
      officialPoints: 500,
      redeemablePoints: 870,
    });

    // 4. Level 6 uncapped completion
    const l6Launched = launchAttempt(
      buildInitialState(
        buildAuthSnapshot({
          balances: { officialPoints: 4200, redeemablePoints: 100 },
          levelInfo: {
            currentLevel: 6,
            levelTitle: "Level 6",
            officialScoreCap: null,
            remainingCapRoom: null,
            isCapReached: false,
            isOfficialScoringUnlocked: true,
          },
        }),
      ),
      {
        attemptId: "att-l6",
        gameSlug: "sky-dash",
        runMode: "credited",
        startedAt: "2027-01-10T10:46:00.000Z",
      },
    );
    expect(l6Launched.ok).toBe(true);
    if (!l6Launched.ok) return;

    const l6Settled = completeLaunchedAttempt(l6Launched.state, {
      attemptId: "att-l6",
      rawScore: 1400,
      endedAt: "2027-01-10T10:47:00.000Z",
      activityId: "act-l6",
    });
    expect(l6Settled.ok).toBe(true);
    if (!l6Settled.ok) return;
    expect(l6Settled.officialOutcome).toBe("awarded-normal");
    expect(l6Settled.state.snapshot.balances).toEqual({
      officialPoints: 5600,
      redeemablePoints: 1500,
    });
    expect(l6Settled.state.snapshot.levelInfo).toEqual({
      currentLevel: 6,
      levelTitle: "Level 6",
      officialScoreCap: null,
      remainingCapRoom: null,
      isCapReached: false,
      isOfficialScoringUnlocked: true,
    });
  });

  it("handles decorative runs: records per-attempt Showcase Score, keeps balances & credits & personalBestScore unchanged", () => {
    const initial = buildInitialState(
      buildAuthSnapshot({
        availableCredits: 3,
        balances: { officialPoints: 600, redeemablePoints: 200 },
      }),
    );

    const launched = launchAttempt(initial, {
      attemptId: "att-dec",
      gameSlug: "sky-dash",
      runMode: "decorative",
      startedAt: "2027-01-10T10:50:00.000Z",
    });
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;

    // Score (999) exceeds existing personalBestScore (510); decorative run must NOT overwrite personalBestScore
    const settled = completeLaunchedAttempt(launched.state, {
      attemptId: "att-dec",
      rawScore: 999,
      endedAt: "2027-01-10T10:51:00.000Z",
      activityId: "act-dec",
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;

    expect(settled.officialOutcome).toBe("decorative");
    expect(settled.record.showcaseScore).toBe(999);
    expect(settled.record.officialPointsAwarded).toBe(0);
    expect(settled.record.redeemablePointsAwarded).toBe(0);
    expect(settled.state.snapshot.availableCredits).toBe(3);
    expect(settled.state.snapshot.balances).toEqual({
      officialPoints: 600,
      redeemablePoints: 200,
    });
    expect(settled.state.gameStatsBySlug["sky-dash"]).toEqual({
      personalBestScore: 510,
      runsLogged: 3,
      creditedRuns: 2,
      decorativeRuns: 1,
    });
    // Ensure lower credited run preserves higher credited best
    const lowerCredited = launchAttempt(settled.state, {
      attemptId: "att-cred-lower",
      gameSlug: "sky-dash",
      runMode: "credited",
      startedAt: "2027-01-10T10:52:00.000Z",
    });
    expect(lowerCredited.ok).toBe(true);
    if (!lowerCredited.ok) return;
    const lowerSettled = completeLaunchedAttempt(lowerCredited.state, {
      attemptId: "att-cred-lower",
      rawScore: 300,
      endedAt: "2027-01-10T10:53:00.000Z",
      activityId: "act-cred-lower",
    });
    expect(lowerSettled.ok).toBe(true);
    if (!lowerSettled.ok) return;
    expect(lowerSettled.state.gameStatsBySlug["sky-dash"].personalBestScore).toBe(510);
  });
});

describe("abandonLaunchedAttempt, failLaunchedAttempt, idempotency, and input rejection", () => {
  it("marks abandoned credited runs without refunding credits or updating run stats/activity", () => {
    const initial = buildInitialState(buildAuthSnapshot({ availableCredits: 3 }));
    const launched = launchAttempt(initial, {
      attemptId: "att-ab",
      gameSlug: "tower-stack",
      runMode: "credited",
      startedAt: "2027-01-10T11:00:00.000Z",
    });
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;
    expect(launched.state.snapshot.availableCredits).toBe(2);

    const abandoned = abandonLaunchedAttempt(launched.state, {
      attemptId: "att-ab",
      endedAt: "2027-01-10T11:00:45.000Z",
    });
    expect(abandoned.ok).toBe(true);
    if (!abandoned.ok) return;

    expect(abandoned.record).toMatchObject({
      attemptId: "att-ab",
      status: "abandoned",
      creditConsumed: true,
      rawScore: null,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: 0,
      endedAt: "2027-01-10T11:00:45.000Z",
    });
    // Consumed credit NOT refunded
    expect(abandoned.state.snapshot.availableCredits).toBe(2);
    expect(abandoned.state.snapshot.balances).toEqual(initial.snapshot.balances);
    expect(abandoned.state.gameStatsBySlug).toEqual(initial.gameStatsBySlug);
    expect(abandoned.state.recentActivity).toEqual(initial.recentActivity);
  });

  it("marks failed credited runs as error with errorMessage and without refunding credits or updating stats", () => {
    const initial = buildInitialState(buildAuthSnapshot({ availableCredits: 2 }));
    const launched = launchAttempt(initial, {
      attemptId: "att-err",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T11:05:00.000Z",
    });
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;

    const failed = failLaunchedAttempt(launched.state, {
      attemptId: "att-err",
      endedAt: "2027-01-10T11:05:20.000Z",
      errorMessage: "  Stage adapter crashed.  ",
    });
    expect(failed.ok).toBe(true);
    if (!failed.ok) return;

    expect(failed.record).toMatchObject({
      attemptId: "att-err",
      status: "error",
      creditConsumed: true,
      rawScore: null,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: 0,
      endedAt: "2027-01-10T11:05:20.000Z",
      errorMessage: "Stage adapter crashed.",
    });
    expect(failed.state.snapshot.availableCredits).toBe(1);
    expect(failed.state.gameStatsBySlug).toEqual(initial.gameStatsBySlug);
    expect(failed.state.recentActivity).toEqual(initial.recentActivity);
  });

  it("enforces single terminal settlement across completion, abandonment, and error", () => {
    const base = buildInitialState(buildAuthSnapshot({ availableCredits: 5 }));
    const l1 = launchAttempt(base, {
      attemptId: "att-once-comp",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T11:10:00.000Z",
    });
    expect(l1.ok).toBe(true);
    if (!l1.ok) return;

    const comp1 = completeLaunchedAttempt(l1.state, {
      attemptId: "att-once-comp",
      rawScore: 150,
      endedAt: "2027-01-10T11:11:00.000Z",
      activityId: "act-once-1",
    });
    expect(comp1.ok).toBe(true);
    if (!comp1.ok) return;

    // Duplicate completion must reject and not double-credit
    const comp2 = completeLaunchedAttempt(comp1.state, {
      attemptId: "att-once-comp",
      rawScore: 150,
      endedAt: "2027-01-10T11:11:01.000Z",
      activityId: "act-once-2",
    });
    expect(comp2.ok).toBe(false);
    if (!comp2.ok) {
      expect(comp2.reason).toBe("attempt-already-settled");
      expect(comp2.existingStatus).toBe("completed");
    }
    expect(comp2.state).toBe(comp1.state);

    // Abandonment & failure after completion must reject
    const abAfterComp = abandonLaunchedAttempt(comp1.state, {
      attemptId: "att-once-comp",
      endedAt: "2027-01-10T11:11:02.000Z",
    });
    expect(abAfterComp.ok).toBe(false);
    if (!abAfterComp.ok) {
      expect(abAfterComp.reason).toBe("attempt-already-settled");
      expect(abAfterComp.existingStatus).toBe("completed");
    }

    const failAfterComp = failLaunchedAttempt(comp1.state, {
      attemptId: "att-once-comp",
      endedAt: "2027-01-10T11:11:03.000Z",
      errorMessage: "Late error",
    });
    expect(failAfterComp.ok).toBe(false);
    if (!failAfterComp.ok) {
      expect(failAfterComp.reason).toBe("attempt-already-settled");
      expect(failAfterComp.existingStatus).toBe("completed");
    }

    // Completion after abandonment or error must reject
    const l2 = launchAttempt(base, {
      attemptId: "att-ab-first",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T11:12:00.000Z",
    });
    expect(l2.ok).toBe(true);
    if (!l2.ok) return;
    const ab2 = abandonLaunchedAttempt(l2.state, {
      attemptId: "att-ab-first",
      endedAt: "2027-01-10T11:12:15.000Z",
    });
    expect(ab2.ok).toBe(true);
    if (!ab2.ok) return;

    const compAfterAb = completeLaunchedAttempt(ab2.state, {
      attemptId: "att-ab-first",
      rawScore: 300,
      endedAt: "2027-01-10T11:12:20.000Z",
      activityId: "act-ab-comp",
    });
    expect(compAfterAb.ok).toBe(false);
    if (!compAfterAb.ok) {
      expect(compAfterAb.reason).toBe("attempt-already-settled");
      expect(compAfterAb.existingStatus).toBe("abandoned");
    }
    expect(compAfterAb.state.snapshot.balances).toEqual(base.snapshot.balances);
  });

  it("rejects invalid rawScore values cleanly while keeping attempt launched and state unchanged", () => {
    const base = buildInitialState();
    const launched = launchAttempt(base, {
      attemptId: "att-bad-score",
      gameSlug: "tower-stack",
      runMode: "credited",
      startedAt: "2027-01-10T11:20:00.000Z",
    });
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;

    for (const badScore of [
      -1,
      12.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ]) {
      const settled = completeLaunchedAttempt(launched.state, {
        attemptId: "att-bad-score",
        rawScore: badScore,
        endedAt: "2027-01-10T11:21:00.000Z",
        activityId: "act-bad",
      });
      expect(settled.ok).toBe(false);
      if (!settled.ok) {
        expect(settled.reason).toBe("invalid-raw-score");
      }
      expect(settled.state).toBe(launched.state);
    }
  });

  it("preserves unrelated state fields, existing game stats, player identity, and recentActivity cap", () => {
    const preExistingActivity = Array.from({ length: 6 }, (_, index) => ({
      id: `act-pre-${index}`,
      category: "store" as const,
      title: `Existing Item ${index}`,
      detail: "Detail",
      timeLabel: "Earlier",
    }));
    const initial = buildInitialState(buildAuthSnapshot(), {
      recentActivity: preExistingActivity,
    });

    const launched = launchAttempt(initial, {
      attemptId: "att-preserve",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-10T11:30:00.000Z",
    });
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;

    const settled = completeLaunchedAttempt(launched.state, {
      attemptId: "att-preserve",
      rawScore: 100,
      endedAt: "2027-01-10T11:31:00.000Z",
      activityId: "act-new",
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;

    // Player identity & unrelated game stats untouched
    expect(settled.state.snapshot.player).toEqual(initial.snapshot.player);
    expect(settled.state.snapshot.hasCompletedOnboarding).toBe(true);
    expect(settled.state.gameStatsBySlug["sky-dash"]).toEqual(
      initial.gameStatsBySlug["sky-dash"],
    );
    // Activity capped at 6 with newest prepended and inputs untouched
    expect(settled.state.recentActivity).toHaveLength(6);
    expect(settled.state.recentActivity[0]?.id).toBe("act-new");
    expect(settled.state.recentActivity[5]?.id).toBe("act-pre-4");
    expect(initial.recentActivity).toHaveLength(6);
    expect(initial.attempts).toHaveLength(0);
  });
});
