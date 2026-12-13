import { describe, expect, it } from "vitest";
import { ILLUSTRATIVE_GAMES } from "@/mock-data/fixtures/games.fixture";
import { PROVISIONAL_GAME_SCORING_CONFIG } from "@/mock-data/fixtures/scoring.fixture";
import {
  calculateAttemptScoring,
  calculateConvertedPoints,
  classifyOfficialScoringOutcome,
  deriveLevelCapInfo,
  getGameScoringConfig,
} from "@/mock-data/scoringEngine";
import type {
  AbandonedGameAttemptRecord,
  CompletedGameAttemptRecord,
  ErrorGameAttemptRecord,
  GameAttemptRecord,
  GameRunMode,
  GameScoringConfig,
  GlobalLevel,
  LaunchedGameAttemptRecord,
  ScoreConversionRate,
} from "@/types/platform";

describe("PROVISIONAL_GAME_SCORING_CONFIG", () => {
  it("defines 1:1 provisional scoring rates for every configured game slug", () => {
    for (const game of ILLUSTRATIVE_GAMES) {
      const config = getGameScoringConfig(game.slug);
      expect(config).toEqual({
        slug: game.slug,
        officialRate: { numerator: 1, denominator: 1 },
        redeemableRate: { numerator: 1, denominator: 1 },
      });
    }
    expect(Object.keys(PROVISIONAL_GAME_SCORING_CONFIG).sort()).toEqual(
      ILLUSTRATIVE_GAMES.map((game) => game.slug).sort(),
    );
  });
});

describe("calculateAttemptScoring — credited mode", () => {
  it("awards 0 Official Competition Points and full Redeemable Game Points at Level 0", () => {
    const result = calculateAttemptScoring({
      gameSlug: "tower-stack",
      rawScore: 340,
      runMode: "credited",
      unlockedLevel: 0,
      currentOfficialPoints: 0,
    });

    expect(result).toEqual({
      gameSlug: "tower-stack",
      runMode: "credited",
      rawScore: 340,
      unlockedLevel: 0,
      officialCap: 0,
      officialCalculatedPoints: 340,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 340,
      showcaseScore: 0,
      previousOfficialPoints: 0,
      updatedOfficialPoints: 0,
      remainingCapRoomBefore: 0,
      remainingCapRoomAfter: 0,
      isCapReached: false,
      wasClampedByCap: true,
    });
  });

  it("awards full Official Competition Points at Level 1 when under cap", () => {
    const result = calculateAttemptScoring({
      gameSlug: "quick-tap",
      rawScore: 220,
      runMode: "credited",
      unlockedLevel: 1,
      currentOfficialPoints: 150,
    });

    expect(result.officialCap).toBe(500);
    expect(result.officialPointsAwarded).toBe(220);
    expect(result.redeemablePointsAwarded).toBe(220);
    expect(result.showcaseScore).toBe(0);
    expect(result.updatedOfficialPoints).toBe(370);
    expect(result.remainingCapRoomBefore).toBe(350);
    expect(result.remainingCapRoomAfter).toBe(130);
    expect(result.isCapReached).toBe(false);
    expect(result.wasClampedByCap).toBe(false);
  });

  it("awards full Official Competition Points at Level 3 within the 1500 cap", () => {
    const result = calculateAttemptScoring({
      gameSlug: "sky-dash",
      rawScore: 400,
      runMode: "credited",
      unlockedLevel: 3,
      currentOfficialPoints: 1000,
    });

    expect(result.officialCap).toBe(1500);
    expect(result.officialPointsAwarded).toBe(400);
    expect(result.updatedOfficialPoints).toBe(1400);
    expect(result.remainingCapRoomBefore).toBe(500);
    expect(result.remainingCapRoomAfter).toBe(100);
    expect(result.redeemablePointsAwarded).toBe(400);
    expect(result.isCapReached).toBe(false);
    expect(result.wasClampedByCap).toBe(false);
  });

  it("clamps Official Competition Points to remaining cap room while leaving Redeemable Points unaffected", () => {
    const result = calculateAttemptScoring({
      gameSlug: "quick-tap",
      rawScore: 250,
      runMode: "credited",
      unlockedLevel: 2,
      currentOfficialPoints: 920,
    });

    expect(result.officialCap).toBe(1000);
    expect(result.officialCalculatedPoints).toBe(250);
    expect(result.officialPointsAwarded).toBe(80);
    expect(result.updatedOfficialPoints).toBe(1000);
    expect(result.remainingCapRoomBefore).toBe(80);
    expect(result.remainingCapRoomAfter).toBe(0);
    expect(result.isCapReached).toBe(true);
    expect(result.wasClampedByCap).toBe(true);
    expect(result.redeemablePointsAwarded).toBe(250);
    expect(result.showcaseScore).toBe(0);
  });

  it("awards 0 Official Points when already at cap while awarding full Redeemable Points", () => {
    const result = calculateAttemptScoring({
      gameSlug: "tower-stack",
      rawScore: 600,
      runMode: "credited",
      unlockedLevel: 4,
      currentOfficialPoints: 2000,
    });

    expect(result.officialCap).toBe(2000);
    expect(result.officialCalculatedPoints).toBe(600);
    expect(result.officialPointsAwarded).toBe(0);
    expect(result.updatedOfficialPoints).toBe(2000);
    expect(result.remainingCapRoomBefore).toBe(0);
    expect(result.remainingCapRoomAfter).toBe(0);
    expect(result.isCapReached).toBe(true);
    expect(result.wasClampedByCap).toBe(true);
    expect(result.redeemablePointsAwarded).toBe(600);
  });

  it("keeps remaining cap room non-negative and never decreases Official Points if existing score already exceeds tier cap", () => {
    const result = calculateAttemptScoring({
      gameSlug: "tower-stack",
      rawScore: 150,
      runMode: "credited",
      unlockedLevel: 1,
      currentOfficialPoints: 650,
    });

    expect(result.officialPointsAwarded).toBe(0);
    expect(result.updatedOfficialPoints).toBe(650);
    expect(result.remainingCapRoomBefore).toBe(0);
    expect(result.remainingCapRoomAfter).toBe(0);
    expect(result.isCapReached).toBe(true);
    expect(result.wasClampedByCap).toBe(true);
    expect(result.redeemablePointsAwarded).toBe(150);
  });

  it("awards uncapped Official Competition Points at Level 6", () => {
    const result = calculateAttemptScoring({
      gameSlug: "sky-dash",
      rawScore: 1850,
      runMode: "credited",
      unlockedLevel: 6,
      currentOfficialPoints: 4500,
    });

    expect(result.officialCap).toBeNull();
    expect(result.officialPointsAwarded).toBe(1850);
    expect(result.redeemablePointsAwarded).toBe(1850);
    expect(result.updatedOfficialPoints).toBe(6350);
    expect(result.remainingCapRoomBefore).toBeNull();
    expect(result.remainingCapRoomAfter).toBeNull();
    expect(result.isCapReached).toBe(false);
    expect(result.wasClampedByCap).toBe(false);
    expect(result.showcaseScore).toBe(0);
  });

  it("handles valid 0 rawScore cleanly in credited mode", () => {
    const result = calculateAttemptScoring({
      gameSlug: "quick-tap",
      rawScore: 0,
      runMode: "credited",
      unlockedLevel: 2,
      currentOfficialPoints: 300,
    });

    expect(result.officialCalculatedPoints).toBe(0);
    expect(result.officialPointsAwarded).toBe(0);
    expect(result.redeemablePointsAwarded).toBe(0);
    expect(result.showcaseScore).toBe(0);
    expect(result.updatedOfficialPoints).toBe(300);
    expect(result.remainingCapRoomAfter).toBe(700);
    expect(result.wasClampedByCap).toBe(false);
  });
});

describe("calculateAttemptScoring — decorative mode", () => {
  it("records Showcase Score equal to rawScore and awards 0 Official and 0 Redeemable Points", () => {
    const result = calculateAttemptScoring({
      gameSlug: "sky-dash",
      rawScore: 475,
      runMode: "decorative",
      unlockedLevel: 3,
      currentOfficialPoints: 900,
    });

    expect(result).toEqual({
      gameSlug: "sky-dash",
      runMode: "decorative",
      rawScore: 475,
      unlockedLevel: 3,
      officialCap: 1500,
      officialCalculatedPoints: 0,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: 475,
      previousOfficialPoints: 900,
      updatedOfficialPoints: 900,
      remainingCapRoomBefore: 600,
      remainingCapRoomAfter: 600,
      isCapReached: false,
      wasClampedByCap: false,
    });
  });

  it("preserves zero points on decorative mode even at Level 6 uncapped or zero score", () => {
    const result = calculateAttemptScoring({
      gameSlug: "tower-stack",
      rawScore: 0,
      runMode: "decorative",
      unlockedLevel: 6,
      currentOfficialPoints: 3200,
    });

    expect(result.showcaseScore).toBe(0);
    expect(result.officialPointsAwarded).toBe(0);
    expect(result.redeemablePointsAwarded).toBe(0);
    expect(result.updatedOfficialPoints).toBe(3200);
    expect(result.remainingCapRoomAfter).toBeNull();
    expect(result.isCapReached).toBe(false);
  });
});

describe("fractional conversion rates & floor rounding", () => {
  it("applies exact integer floor rounding for fractional ratios", () => {
    const customConfigMap: Record<string, GameScoringConfig> = {
      "quick-tap": {
        slug: "quick-tap",
        officialRate: { numerator: 1, denominator: 3 },
        redeemableRate: { numerator: 2, denominator: 5 },
      },
    };

    const resultLow = calculateAttemptScoring(
      {
        gameSlug: "quick-tap",
        rawScore: 2,
        runMode: "credited",
        unlockedLevel: 1,
        currentOfficialPoints: 0,
      },
      customConfigMap,
    );
    expect(resultLow.officialCalculatedPoints).toBe(0);
    expect(resultLow.officialPointsAwarded).toBe(0);
    expect(resultLow.redeemablePointsAwarded).toBe(0);

    const resultMid = calculateAttemptScoring(
      {
        gameSlug: "quick-tap",
        rawScore: 11,
        runMode: "credited",
        unlockedLevel: 1,
        currentOfficialPoints: 0,
      },
      customConfigMap,
    );
    // floor(11 * 1 / 3) = 3; floor(11 * 2 / 5) = floor(22 / 5) = 4
    expect(resultMid.officialCalculatedPoints).toBe(3);
    expect(resultMid.officialPointsAwarded).toBe(3);
    expect(resultMid.redeemablePointsAwarded).toBe(4);
  });

  it("computes large safe-integer conversions accurately without intermediate product overflow", () => {
    // 5_000_000_000_000_000 * 2 exceeds Number.MAX_SAFE_INTEGER (9_007_199_254_740_991),
    // but (5_000_000_000_000_000 * 2) / 3 = 3_333_333_333_333_333 fits within MAX_SAFE_INTEGER.
    const converted = calculateConvertedPoints(5_000_000_000_000_000, {
      numerator: 2,
      denominator: 3,
    });
    expect(converted).toBe(3_333_333_333_333_333);

    const maxSafeResult = calculateAttemptScoring({
      gameSlug: "tower-stack",
      rawScore: Number.MAX_SAFE_INTEGER,
      runMode: "credited",
      unlockedLevel: 6,
      currentOfficialPoints: 0,
    });
    expect(maxSafeResult.officialPointsAwarded).toBe(Number.MAX_SAFE_INTEGER);
    expect(maxSafeResult.redeemablePointsAwarded).toBe(Number.MAX_SAFE_INTEGER);
  });
});

describe("strict validation & overflow rejection", () => {
  it("rejects negative, fractional, NaN, Infinity, -Infinity, and unsafe rawScore values", () => {
    const invalidRawScores = [
      -1,
      -500,
      10.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ];

    for (const badScore of invalidRawScores) {
      expect(() =>
        calculateAttemptScoring({
          gameSlug: "tower-stack",
          rawScore: badScore,
          runMode: "credited",
          unlockedLevel: 1,
          currentOfficialPoints: 0,
        }),
      ).toThrow();
    }
  });

  it("rejects invalid currentOfficialPoints, invalid levels, and invalid runMode", () => {
    for (const badOfficial of [-1, 12.25, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() =>
        calculateAttemptScoring({
          gameSlug: "tower-stack",
          rawScore: 100,
          runMode: "credited",
          unlockedLevel: 1,
          currentOfficialPoints: badOfficial,
        }),
      ).toThrow();
    }

    for (const badLevel of [-1, 7, 1.5, Number.NaN] as unknown as GlobalLevel[]) {
      expect(() =>
        calculateAttemptScoring({
          gameSlug: "tower-stack",
          rawScore: 100,
          runMode: "credited",
          unlockedLevel: badLevel,
          currentOfficialPoints: 0,
        }),
      ).toThrow();
    }

    expect(() =>
      calculateAttemptScoring({
        gameSlug: "tower-stack",
        rawScore: 100,
        runMode: "showcase" as unknown as GameRunMode,
        unlockedLevel: 1,
        currentOfficialPoints: 0,
      }),
    ).toThrow();
  });

  it("rejects invalid conversion rates even on decorative runs", () => {
    const invalidRates: ScoreConversionRate[] = [
      { numerator: 1, denominator: 0 },
      { numerator: 1, denominator: -2 },
      { numerator: -1, denominator: 1 },
      { numerator: 0.5, denominator: 1 },
      { numerator: 1, denominator: 2.5 },
      { numerator: Number.NaN, denominator: 1 },
      { numerator: 1, denominator: Number.POSITIVE_INFINITY },
      { numerator: Number.MAX_SAFE_INTEGER + 1, denominator: 1 },
    ];

    for (const badRate of invalidRates) {
      const badConfigMap: Record<string, GameScoringConfig> = {
        "quick-tap": {
          slug: "quick-tap",
          officialRate: badRate,
          redeemableRate: { numerator: 1, denominator: 1 },
        },
      };

      expect(() =>
        calculateAttemptScoring(
          {
            gameSlug: "quick-tap",
            rawScore: 100,
            runMode: "decorative",
            unlockedLevel: 1,
            currentOfficialPoints: 0,
          },
          badConfigMap,
        ),
      ).toThrow();
    }
  });

  it("rejects unknown game slugs and prototype property names", () => {
    for (const badSlug of ["unknown-game", "", "toString", "constructor"]) {
      expect(() =>
        calculateAttemptScoring({
          gameSlug: badSlug,
          rawScore: 100,
          runMode: "credited",
          unlockedLevel: 1,
          currentOfficialPoints: 0,
        }),
      ).toThrow();
    }
  });

  it("rejects converted scores and summed Official totals that exceed Number.MAX_SAFE_INTEGER", () => {
    expect(() =>
      calculateConvertedPoints(Number.MAX_SAFE_INTEGER, {
        numerator: 2,
        denominator: 1,
      }),
    ).toThrow(RangeError);

    expect(() =>
      calculateAttemptScoring({
        gameSlug: "sky-dash",
        rawScore: 1,
        runMode: "credited",
        unlockedLevel: 6,
        currentOfficialPoints: Number.MAX_SAFE_INTEGER,
      }),
    ).toThrow(RangeError);
  });
});

describe("deriveLevelCapInfo", () => {
  it("derives Level 0, Levels 1-5 open/saturated, and Level 6 uncapped states from illustrative tiers", () => {
    expect(deriveLevelCapInfo(0, 0)).toEqual({
      currentLevel: 0,
      levelTitle: "Level 0",
      officialScoreCap: 0,
      remainingCapRoom: 0,
      isCapReached: false,
      isOfficialScoringUnlocked: false,
    });

    expect(deriveLevelCapInfo(2, 625)).toEqual({
      currentLevel: 2,
      levelTitle: "Level 2",
      officialScoreCap: 1000,
      remainingCapRoom: 375,
      isCapReached: false,
      isOfficialScoringUnlocked: true,
    });

    expect(deriveLevelCapInfo(5, 3000)).toEqual({
      currentLevel: 5,
      levelTitle: "Level 5",
      officialScoreCap: 3000,
      remainingCapRoom: 0,
      isCapReached: true,
      isOfficialScoringUnlocked: true,
    });

    expect(deriveLevelCapInfo(6, 5000)).toEqual({
      currentLevel: 6,
      levelTitle: "Level 6",
      officialScoreCap: null,
      remainingCapRoom: null,
      isCapReached: false,
      isOfficialScoringUnlocked: true,
    });
  });
});

describe("classifyOfficialScoringOutcome", () => {
  it("classifies decorative attempts cleanly, including zero score and Level 0 / at-cap states", () => {
    const decorativeStandard = calculateAttemptScoring({
      gameSlug: "sky-dash",
      rawScore: 475,
      runMode: "decorative",
      unlockedLevel: 3,
      currentOfficialPoints: 900,
    });
    expect(classifyOfficialScoringOutcome(decorativeStandard)).toBe("decorative");

    const decorativeZeroLevel0 = calculateAttemptScoring({
      gameSlug: "tower-stack",
      rawScore: 0,
      runMode: "decorative",
      unlockedLevel: 0,
      currentOfficialPoints: 0,
    });
    expect(classifyOfficialScoringOutcome(decorativeZeroLevel0)).toBe("decorative");

    const decorativeZeroAtCap = calculateAttemptScoring({
      gameSlug: "quick-tap",
      rawScore: 0,
      runMode: "decorative",
      unlockedLevel: 2,
      currentOfficialPoints: 1000,
    });
    expect(classifyOfficialScoringOutcome(decorativeZeroAtCap)).toBe("decorative");
  });

  it("classifies credited Level 0 runs as qr-locked rather than cap-already-reached", () => {
    const level0WithScore = calculateAttemptScoring({
      gameSlug: "tower-stack",
      rawScore: 340,
      runMode: "credited",
      unlockedLevel: 0,
      currentOfficialPoints: 0,
    });
    expect(level0WithScore.wasClampedByCap).toBe(true);
    expect(classifyOfficialScoringOutcome(level0WithScore)).toBe("qr-locked");

    const level0ZeroScore = calculateAttemptScoring({
      gameSlug: "tower-stack",
      rawScore: 0,
      runMode: "credited",
      unlockedLevel: 0,
      currentOfficialPoints: 0,
    });
    expect(level0ZeroScore.wasClampedByCap).toBe(false);
    expect(classifyOfficialScoringOutcome(level0ZeroScore)).toBe("qr-locked");
  });

  it("classifies credited runs that start with zero remaining cap room as cap-already-reached", () => {
    const atCapPositiveScore = calculateAttemptScoring({
      gameSlug: "tower-stack",
      rawScore: 600,
      runMode: "credited",
      unlockedLevel: 4,
      currentOfficialPoints: 2000,
    });
    expect(classifyOfficialScoringOutcome(atCapPositiveScore)).toBe(
      "cap-already-reached",
    );

    const overCapZeroScore = calculateAttemptScoring({
      gameSlug: "tower-stack",
      rawScore: 0,
      runMode: "credited",
      unlockedLevel: 1,
      currentOfficialPoints: 650,
    });
    expect(classifyOfficialScoringOutcome(overCapZeroScore)).toBe(
      "cap-already-reached",
    );
  });

  it("classifies partially clamped awards separately from exact-fit cap completions", () => {
    const partiallyClamped = calculateAttemptScoring({
      gameSlug: "quick-tap",
      rawScore: 250,
      runMode: "credited",
      unlockedLevel: 2,
      currentOfficialPoints: 920,
    });
    expect(partiallyClamped.officialPointsAwarded).toBe(80);
    expect(partiallyClamped.isCapReached).toBe(true);
    expect(classifyOfficialScoringOutcome(partiallyClamped)).toBe(
      "partially-clamped",
    );

    const exactFitAtCap = calculateAttemptScoring({
      gameSlug: "quick-tap",
      rawScore: 80,
      runMode: "credited",
      unlockedLevel: 2,
      currentOfficialPoints: 920,
    });
    expect(exactFitAtCap.officialPointsAwarded).toBe(80);
    expect(exactFitAtCap.remainingCapRoomAfter).toBe(0);
    expect(exactFitAtCap.isCapReached).toBe(true);
    expect(exactFitAtCap.wasClampedByCap).toBe(false);
    expect(classifyOfficialScoringOutcome(exactFitAtCap)).toBe("awarded-normal");
  });

  it("classifies eligible credited full awards and zero-score eligible runs as awarded-normal", () => {
    const normalRun = calculateAttemptScoring({
      gameSlug: "quick-tap",
      rawScore: 220,
      runMode: "credited",
      unlockedLevel: 1,
      currentOfficialPoints: 150,
    });
    expect(classifyOfficialScoringOutcome(normalRun)).toBe("awarded-normal");

    const zeroScoreEligible = calculateAttemptScoring({
      gameSlug: "quick-tap",
      rawScore: 0,
      runMode: "credited",
      unlockedLevel: 2,
      currentOfficialPoints: 300,
    });
    expect(zeroScoreEligible.wasClampedByCap).toBe(false);
    expect(classifyOfficialScoringOutcome(zeroScoreEligible)).toBe("awarded-normal");

    const uncappedLevel6 = calculateAttemptScoring({
      gameSlug: "sky-dash",
      rawScore: 1850,
      runMode: "credited",
      unlockedLevel: 6,
      currentOfficialPoints: 4500,
    });
    expect(classifyOfficialScoringOutcome(uncappedLevel6)).toBe("awarded-normal");
  });
});

describe("GameAttemptRecord discriminated union contracts", () => {
  it("supports type-safe narrowing across launched, completed, abandoned, and error records", () => {
    const launchConfig = getGameScoringConfig("quick-tap");

    const launchedRecord: LaunchedGameAttemptRecord = {
      attemptId: "att-1",
      gameSlug: "quick-tap",
      runMode: "credited",
      status: "launched",
      creditConsumed: true,
      scoringConfigSnapshot: launchConfig,
      rawScore: null,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: 0,
      startedAt: "2027-01-01T10:00:00.000Z",
      endedAt: null,
    };

    const scoringResult = calculateAttemptScoring(
      {
        gameSlug: launchedRecord.gameSlug,
        rawScore: 180,
        runMode: launchedRecord.runMode,
        unlockedLevel: 1,
        currentOfficialPoints: 100,
      },
      { [launchConfig.slug]: launchConfig },
    );

    const completedRecord: CompletedGameAttemptRecord = {
      ...launchedRecord,
      status: "completed",
      rawScore: scoringResult.rawScore,
      officialPointsAwarded: scoringResult.officialPointsAwarded,
      redeemablePointsAwarded: scoringResult.redeemablePointsAwarded,
      showcaseScore: scoringResult.showcaseScore,
      endedAt: "2027-01-01T10:01:30.000Z",
      scoringResult,
    };

    const abandonedRecord: AbandonedGameAttemptRecord = {
      ...launchedRecord,
      attemptId: "att-2",
      status: "abandoned",
      rawScore: null,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: 0,
      endedAt: "2027-01-01T10:02:00.000Z",
    };

    const errorRecord: ErrorGameAttemptRecord = {
      ...launchedRecord,
      attemptId: "att-3",
      status: "error",
      rawScore: null,
      officialPointsAwarded: 0,
      redeemablePointsAwarded: 0,
      showcaseScore: 0,
      endedAt: "2027-01-01T10:03:00.000Z",
      errorMessage: "Game stage timed out during initialization.",
    };

    const records: GameAttemptRecord[] = [
      launchedRecord,
      completedRecord,
      abandonedRecord,
      errorRecord,
    ];

    const summaries = records.map((record) => {
      switch (record.status) {
        case "launched":
          return {
            status: record.status,
            hasEnded: record.endedAt !== null,
            hasScore: record.rawScore !== null,
          };
        case "completed":
          return {
            status: record.status,
            hasEnded: record.endedAt.length > 0,
            hasScore: record.scoringResult.officialPointsAwarded === 180,
          };
        case "abandoned":
          return {
            status: record.status,
            hasEnded: record.endedAt.length > 0,
            hasScore: record.rawScore !== null,
          };
        case "error":
          return {
            status: record.status,
            hasEnded: record.endedAt.length > 0,
            hasScore: record.rawScore !== null,
            errorMessage: record.errorMessage,
          };
        default: {
          const exhaustive: never = record;
          return exhaustive;
        }
      }
    });

    expect(summaries).toEqual([
      { status: "launched", hasEnded: false, hasScore: false },
      { status: "completed", hasEnded: true, hasScore: true },
      { status: "abandoned", hasEnded: true, hasScore: false },
      {
        status: "error",
        hasEnded: true,
        hasScore: false,
        errorMessage: "Game stage timed out during initialization.",
      },
    ]);
  });
});
