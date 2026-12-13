import { describe, expect, it } from "vitest";
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import { STORE_REWARD_CATALOGUE } from "@/mock-data/fixtures/store.fixture";
import { simulateMockStoreRedemption } from "@/mock-data/mockClient";
import { deriveLevelCapInfo } from "@/mock-data/scoringEngine";
import {
  createInitialLifecycleState,
  createSessionCoordinator,
} from "@/mock-data/sessionCoordinator";
import {
  launchAttempt,
  completeLaunchedAttempt,
  failLaunchedAttempt,
  abandonLaunchedAttempt,
} from "@/mock-data/sessionLifecycle";
import {
  ACTIVE_SESSION_NAMESPACE_KEY,
  INTERRUPTED_ATTEMPT_ABANDON_REASON,
  SESSION_STORAGE_SCHEMA_VERSION,
  buildPersistedSessionEnvelope,
  buildPersistedSessionKey,
  deriveSessionNamespace,
  hydrateSessionFromStorage,
  loadAndRecoverNamespace,
  parseAndValidatePersistedEnvelope,
  persistGuestLogoutMarker,
  persistSessionState,
  recoverInterruptedAttempts,
  removeSessionNamespace,
  type BrowserStorageLike,
} from "@/mock-data/sessionPersistence";
import { UNAUTHENTICATED_SESSION_SNAPSHOT } from "@/mock-data/sessionDefaults";
import type {
  ActivityNotification,
  GlobalLevel,
  OwnerInventoryItem,
  PlayerSessionSnapshot,
} from "@/types/platform";

interface MemoryStorage extends BrowserStorageLike {
  dump(): Record<string, string>;
  setRaw(key: string, value: string): void;
  getRaw(key: string): string | null;
}

function createMemoryStorage(): MemoryStorage {
  const store = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    setItem(key: string, value: string): void {
      store.set(key, String(value));
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    dump(): Record<string, string> {
      return Object.fromEntries(store.entries());
    },
    setRaw(key: string, value: string): void {
      store.set(key, value);
    },
    getRaw(key: string): string | null {
      return store.get(key) ?? null;
    },
  };
}

function makePlayerSnapshot(
  options: {
    id?: string;
    handle?: string;
    displayName?: string;
    level?: GlobalLevel;
    officialPoints?: number;
    redeemablePoints?: number;
    availableCredits?: number;
    email?: string;
    phone?: string;
    hasCompletedOnboarding?: boolean;
  } = {}
): PlayerSessionSnapshot {
  const level = options.level ?? 2;
  const officialPoints = options.officialPoints ?? 140;
  return {
    isAuthenticated: true,
    hasCompletedOnboarding: options.hasCompletedOnboarding ?? true,
    player: {
      id: options.id ?? "stu-persist-1",
      handle: options.handle ?? "persist_player",
      displayName: options.displayName ?? "Player 11",
      avatarSrc: "/assets/avatar-adventurer.svg",
      characterId: "kaelen",
      characterName: "Character A",
      factionId: "ember-forge",
      factionName: "Team 1",
      email: options.email,
      phone: options.phone,
      individualRank: 11,
      factionContributionPoints: officialPoints,
    },
    balances: {
      officialPoints,
      redeemablePoints: options.redeemablePoints ?? 220,
    },
    availableCredits: options.availableCredits ?? 4,
    levelInfo: deriveLevelCapInfo(level, officialPoints),
  };
}

describe("sessionPersistence — versioned schema, recovery, isolation & security", () => {
  it("1. round-trips authenticated session, QR level, stats, activity, Store inventory & notifications with schemaVersion 1", () => {
    const storage = createMemoryStorage();
    const initialSnapshot = makePlayerSnapshot({
      level: 3,
      officialPoints: 250,
      redeemablePoints: 310,
      availableCredits: 3,
    });
    const baseState = createInitialLifecycleState(initialSnapshot);
    const launched = launchAttempt(baseState, {
      attemptId: "att-win-1",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-11T10:00:00.000Z",
    });
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;

    const completed = completeLaunchedAttempt(launched.state, {
      attemptId: "att-win-1",
      rawScore: 500,
      endedAt: "2027-01-11T10:01:00.000Z",
      activityId: "act-win-1",
      gameTitle: "Rune Pulse",
    });
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;

    const inventoryItems: OwnerInventoryItem[] = [
      {
        id: "inv-ticket-1",
        rewardId: "rw-pass-1",
        title: "Cultural Night Front Pass",
        category: "Event Ticket",
        statusLabel: "Issued",
        acquisitionMethod: "redeemable-points",
        acquiredAtLabel: "Jan 11",
        detailNote: "QR entry ready",
        ticketEntryStatus: "issued",
      },
    ];
    const notifications: ActivityNotification[] = [
      {
        id: "notif-1",
        title: "Reward Redeemed",
        detail: "Issued Cultural Night Front Pass.",
        timeLabel: "Just now",
        tone: "redeemable",
      },
    ];

    const persisted = persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: completed.state,
        inventoryItems,
        notifications,
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T10:01:05.000Z",
      },
      storage
    );

    expect(persisted.ok).toBe(true);
    expect(persisted.serialized).not.toBeNull();

    expect(persisted.serialized).not.toContain("individualRank");
    expect(persisted.serialized).not.toContain("factionContributionPoints");
    expect(persisted.serialized).not.toContain("levelInfo");

    const rawEnvelope = JSON.parse(persisted.serialized ?? "{}");
    expect(rawEnvelope.schemaVersion).toBe(SESSION_STORAGE_SCHEMA_VERSION);
    expect(rawEnvelope.namespace).toBe("auth:stu-persist-1:persist_player");

    const hydrated = hydrateSessionFromStorage("2027-01-11T10:05:00.000Z", storage);
    expect(hydrated.status).toBe("restored");
    if (hydrated.status !== "restored") return;

    expect(hydrated.recoveredInterruptedCount).toBe(0);
    expect(hydrated.state.snapshot.levelInfo.currentLevel).toBe(3);
    expect(hydrated.state.snapshot.balances).toEqual(completed.state.snapshot.balances);
    expect(hydrated.state.snapshot.availableCredits).toBe(2);
    expect(hydrated.state.attempts).toHaveLength(1);
    expect(hydrated.state.gameStatsBySlug["quick-tap"]?.personalBestScore).toBe(500);
    expect(hydrated.state.recentActivity).toEqual(completed.state.recentActivity);
    expect(hydrated.meta.inventoryItems).toEqual(inventoryItems);
    expect(hydrated.meta.notifications).toEqual(notifications);
  });

  it("2. strips optional PII fields (email, phone) and never emits or accepts credential/secret fields", () => {
    const storage = createMemoryStorage();
    const snapshotWithPii = makePlayerSnapshot({
      email: "student@iiitg.ac.in",
      phone: "+91-9999999999",
    });
    const state = createInitialLifecycleState(snapshotWithPii);

    const saved = persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state,
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T10:10:00.000Z",
      },
      storage
    );

    expect(saved.ok).toBe(true);
    expect(saved.serialized).not.toContain("student@iiitg.ac.in");
    expect(saved.serialized).not.toContain("9999999999");
    expect(saved.serialized).not.toContain("password");

    const namespace = deriveSessionNamespace(snapshotWithPii, "authenticated")!;
    const key = buildPersistedSessionKey(namespace);
    const parsedWithSecret = JSON.parse(saved.serialized!);
    parsedWithSecret.payload.password = "leaked-secret";
    storage.setRaw(key, JSON.stringify(parsedWithSecret));

    const outcome = hydrateSessionFromStorage("2027-01-11T10:11:00.000Z", storage);
    expect(outcome.status).toBe("corrupted");
    if (outcome.status === "corrupted") {
      expect(outcome.reason).toBe("forbidden-secret-field");
    }
    expect(storage.getRaw(key)).toBeNull();
    expect(storage.getRaw(ACTIVE_SESSION_NAMESPACE_KEY)).toBeNull();
  });

  it("3. rejects malformed JSON, missing fields, unsupported schema versions, and cleans corrupted entries", () => {
    const storage = createMemoryStorage();
    const ns = "auth:stu-bad:bad_user";
    const nsKey = buildPersistedSessionKey(ns);
    storage.setRaw(
      ACTIVE_SESSION_NAMESPACE_KEY,
      JSON.stringify({ schemaVersion: 1, mode: "namespace", namespace: ns })
    );
    storage.setRaw(nsKey, "{not-valid-json");

    const badJson = hydrateSessionFromStorage("2027-01-11T10:12:00.000Z", storage);
    expect(badJson.status).toBe("corrupted");
    if (badJson.status === "corrupted") {
      expect(badJson.reason).toBe("malformed-json");
    }
    expect(storage.getRaw(nsKey)).toBeNull();
    expect(storage.getRaw(ACTIVE_SESSION_NAMESPACE_KEY)).toBeNull();

    // Unsupported schema version
    const envelope = buildPersistedSessionEnvelope({
      presetId: "authenticated",
      activeDevPresetKey: "authenticated",
      state: createInitialLifecycleState(makePlayerSnapshot({ id: "stu-v2", handle: "v2" })),
      inventoryItems: [],
      notifications: [],
      isLeaderboardEmpty: false,
      isEventsEmpty: false,
      savedAt: "2027-01-11T10:12:00.000Z",
    })!;
    const v2Json = JSON.stringify({ ...envelope, schemaVersion: 2 });
    const v2Res = parseAndValidatePersistedEnvelope(v2Json);
    expect(v2Res.ok).toBe(false);
    if (!v2Res.ok) {
      expect(v2Res.reason).toBe("unsupported-version");
    }

    const v0Res = parseAndValidatePersistedEnvelope(
      JSON.stringify({ ...envelope, schemaVersion: 0 })
    );
    expect(v0Res.ok).toBe(false);
    if (!v0Res.ok) {
      expect(v0Res.reason).toBe("unsupported-version");
    }

    const vStrRes = parseAndValidatePersistedEnvelope(
      JSON.stringify({ ...envelope, schemaVersion: "1" })
    );
    expect(vStrRes.ok).toBe(false);
    if (!vStrRes.ok) {
      expect(vStrRes.reason).toBe("unsupported-version");
    }

    // Missing required payload fields
    const missingPlayer = JSON.parse(JSON.stringify(envelope));
    delete missingPlayer.payload.player;
    const missingRes = parseAndValidatePersistedEnvelope(JSON.stringify(missingPlayer));
    expect(missingRes.ok).toBe(false);
    if (!missingRes.ok) {
      expect(missingRes.reason).toBe("invalid-fields");
    }
  });

  it("4. rejects negative/NaN/non-integer balances, invalid levels, prototype keys & malformed attempt records", () => {
    const validSnap = makePlayerSnapshot({ id: "stu-val", handle: "val" });
    const baseEnvelope = buildPersistedSessionEnvelope({
      presetId: "authenticated",
      activeDevPresetKey: "authenticated",
      state: createInitialLifecycleState(validSnap),
      inventoryItems: [],
      notifications: [],
      isLeaderboardEmpty: false,
      isEventsEmpty: false,
      savedAt: "2027-01-11T10:15:00.000Z",
    })!;

    // Negative credits / non-integer points
    const badCredits = structuredClone(baseEnvelope) as unknown as Record<string, Record<string, unknown>>;
    badCredits.payload.availableCredits = -1;
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(badCredits)).ok).toBe(false);

    const floatPoints = structuredClone(baseEnvelope) as unknown as {
      payload: { balances: { officialPoints: number } };
    };
    floatPoints.payload.balances.officialPoints = 12.5;
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(floatPoints)).ok).toBe(false);

    // Invalid global level (e.g. Level 7)
    const badLevel = structuredClone(baseEnvelope) as unknown as {
      payload: { unlockedLevel: number };
    };
    badLevel.payload.unlockedLevel = 7;
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(badLevel)).ok).toBe(false);

    // Forbidden __proto__ key inside stats map
    const rawProtoJson = JSON.stringify(baseEnvelope).replace(
      '"gameStatsBySlug":{}',
      '"gameStatsBySlug":{"__proto__":{"slug":"__proto__","plays":1,"personalBest":10,"lastScore":10,"lastPlayedAt":"2027-01-11T10:00:00.000Z"}}'
    );
    expect(parseAndValidatePersistedEnvelope(rawProtoJson).ok).toBe(false);

    // Malformed launched attempt carrying non-null rawScore or non-zero points
    const badAttempt = structuredClone(baseEnvelope) as unknown as {
      payload: { attempts: unknown[] };
    };
    badAttempt.payload.attempts = [
      {
        attemptId: "att-bad-launched",
        gameSlug: "quick-tap",
        runMode: "credited",
        status: "launched",
        creditConsumed: true,
        startedAt: "2027-01-11T10:00:00.000Z",
        endedAt: null,
        rawScore: 100, // invalid for launched
        officialPointsAwarded: 0,
        redeemablePointsAwarded: 0,
        showcaseScore: 0,
        launchLevel: 2,
        launchOfficialPoints: 140,
        launchScoringConfig: {
          slug: "quick-tap",
          officialRate: { numerator: 1, denominator: 10 },
          redeemableRate: { numerator: 1, denominator: 20 },
        },
      },
    ];
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(badAttempt)).ok).toBe(false);

    // Completed attempt missing scoringResult & errored attempt with non-zero points
    const badCompleted = structuredClone(baseEnvelope) as unknown as {
      payload: { attempts: unknown[] };
    };
    badCompleted.payload.attempts = [
      {
        attemptId: "att-bad-completed",
        gameSlug: "quick-tap",
        runMode: "credited",
        status: "completed",
        creditConsumed: true,
        startedAt: "2027-01-11T10:00:00.000Z",
        endedAt: "2027-01-11T10:01:00.000Z",
        rawScore: 100,
        officialPointsAwarded: 10,
        redeemablePointsAwarded: 5,
        showcaseScore: 100,
        launchLevel: 2,
        launchOfficialPoints: 140,
        launchScoringConfig: {
          slug: "quick-tap",
          officialRate: { numerator: 1, denominator: 10 },
          redeemableRate: { numerator: 1, denominator: 20 },
        },
        scoringResult: null,
      },
    ];
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(badCompleted)).ok).toBe(false);

    const badError = structuredClone(baseEnvelope) as unknown as {
      payload: { attempts: unknown[] };
    };
    badError.payload.attempts = [
      {
        attemptId: "att-bad-error",
        gameSlug: "quick-tap",
        runMode: "credited",
        status: "error",
        creditConsumed: true,
        startedAt: "2027-01-11T10:00:00.000Z",
        endedAt: "2027-01-11T10:01:00.000Z",
        rawScore: null,
        officialPointsAwarded: 25,
        redeemablePointsAwarded: 0,
        showcaseScore: 0,
        launchLevel: 2,
        launchOfficialPoints: 140,
        launchScoringConfig: {
          slug: "quick-tap",
          officialRate: { numerator: 1, denominator: 10 },
          redeemableRate: { numerator: 1, denominator: 20 },
        },
      },
    ];
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(badError)).ok).toBe(false);
  });

  it("5. recomputes derived LevelCapInfo rather than trusting stale client data", () => {
    const storage = createMemoryStorage();
    const state = createInitialLifecycleState(
      makePlayerSnapshot({ level: 1, officialPoints: 500 })
    );
    persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state,
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T10:20:00.000Z",
      },
      storage
    );

    const hydrated = hydrateSessionFromStorage("2027-01-11T10:21:00.000Z", storage);
    expect(hydrated.status).toBe("restored");
    if (hydrated.status !== "restored") return;

    expect(hydrated.state.snapshot.levelInfo.currentLevel).toBe(1);
    expect(hydrated.state.snapshot.levelInfo.isCapReached).toBe(true);
    expect(hydrated.state.snapshot.levelInfo.remainingCapRoom).toBe(0);
  });

  it("6. isolates dev presets that share a player id (level-3-active vs zero-credits-decorative) and prevents namespace tampering", () => {
    const storage = createMemoryStorage();
    const activePreset = DEV_PRESETS["level-3-active"];
    const zeroPreset = DEV_PRESETS["zero-credits-decorative"];

    const nsActive = deriveSessionNamespace(activePreset.snapshot, activePreset.id);
    const nsZero = deriveSessionNamespace(zeroPreset.snapshot, zeroPreset.id);
    expect(nsActive).not.toBeNull();
    expect(nsZero).not.toBeNull();
    expect(nsActive).not.toBe(nsZero);

    persistSessionState(
      {
        presetId: activePreset.id,
        activeDevPresetKey: activePreset.id,
        state: createInitialLifecycleState(activePreset.snapshot),
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T10:25:00.000Z",
      },
      storage
    );
    persistSessionState(
      {
        presetId: zeroPreset.id,
        activeDevPresetKey: zeroPreset.id,
        state: createInitialLifecycleState(zeroPreset.snapshot),
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T10:26:00.000Z",
      },
      storage
    );

    const hydrated = hydrateSessionFromStorage("2027-01-11T10:27:00.000Z", storage);
    expect(hydrated.status).toBe("restored");
    if (hydrated.status !== "restored") return;
    expect(hydrated.meta.activeDevPresetKey).toBe(zeroPreset.id);
    expect(hydrated.state.snapshot.availableCredits).toBe(0);

    // Loading the active preset namespace directly remains intact with its original credits
    const reloadedActive = loadAndRecoverNamespace(nsActive!, "2027-01-11T10:28:00.000Z", storage);
    expect(reloadedActive.found).toBe(true);
    if (reloadedActive.found) {
      expect(reloadedActive.state.snapshot.availableCredits).toBe(
        activePreset.snapshot.availableCredits
      );
    }

    // Tampered namespace inside payload fails namespace-mismatch check
    const rawZeroKey = buildPersistedSessionKey(nsZero!);
    const rawZero = JSON.parse(storage.getRaw(rawZeroKey)!);
    rawZero.namespace = nsActive;
    storage.setRaw(rawZeroKey, JSON.stringify(rawZero));

    const tampered = loadAndRecoverNamespace(nsZero!, "2027-01-11T10:29:00.000Z", storage);
    expect(tampered.found).toBe(false);
    if (!tampered.found) {
      expect(tampered.corrupted).toBe(true);
      expect(tampered.reason).toBe("namespace-mismatch");
    }
    expect(storage.getRaw(rawZeroKey)).toBeNull();
  });

  it("7. isolates separate student login accounts cleanly without cross-player leakage", () => {
    const storage = createMemoryStorage();
    const alice = makePlayerSnapshot({
      id: "stu-preview-alice",
      handle: "alice",
      displayName: "Alice",
      level: 4,
      officialPoints: 1800,
      redeemablePoints: 900,
      availableCredits: 5,
    });
    const bob = makePlayerSnapshot({
      id: "stu-preview-bob",
      handle: "bob",
      displayName: "Bob",
      level: 1,
      officialPoints: 50,
      redeemablePoints: 30,
      availableCredits: 1,
    });

    persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: createInitialLifecycleState(alice),
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T10:30:00.000Z",
      },
      storage
    );

    const bobNs = deriveSessionNamespace(bob, "authenticated")!;
    const bobCheckBefore = loadAndRecoverNamespace(bobNs, "2027-01-11T10:31:00.000Z", storage);
    expect(bobCheckBefore.found).toBe(false);

    persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: createInitialLifecycleState(bob),
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T10:32:00.000Z",
      },
      storage
    );

    const aliceNs = deriveSessionNamespace(alice, "authenticated")!;
    const aliceRestored = loadAndRecoverNamespace(aliceNs, "2027-01-11T10:33:00.000Z", storage);
    expect(aliceRestored.found).toBe(true);
    if (aliceRestored.found) {
      expect(aliceRestored.state.snapshot.player?.handle).toBe("alice");
      expect(aliceRestored.state.snapshot.balances.officialPoints).toBe(1800);
      expect(aliceRestored.state.snapshot.availableCredits).toBe(5);
    }
  });

  it("8. recovers interrupted launched CREDITED attempts as abandoned without credit refund or stat/point changes", () => {
    const storage = createMemoryStorage();
    const initial = makePlayerSnapshot({
      level: 2,
      officialPoints: 100,
      redeemablePoints: 150,
      availableCredits: 3,
    });
    const launched = launchAttempt(createInitialLifecycleState(initial), {
      attemptId: "att-interrupted-credited",
      gameSlug: "quick-tap",
      runMode: "credited",
      startedAt: "2027-01-11T11:00:00.000Z",
    });
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;
    expect(launched.state.snapshot.availableCredits).toBe(2);

    persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: launched.state,
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T11:00:02.000Z",
      },
      storage
    );

    const restored = hydrateSessionFromStorage("2027-01-11T11:05:00.000Z", storage);
    expect(restored.status).toBe("restored");
    if (restored.status !== "restored") return;

    expect(restored.recoveredInterruptedCount).toBe(1);
    expect(restored.state.snapshot.availableCredits).toBe(2); // credit stays consumed
    expect(restored.state.snapshot.balances).toEqual({
      officialPoints: 100,
      redeemablePoints: 150,
    });
    expect(restored.state.gameStatsBySlug).toEqual({});
    expect(restored.state.recentActivity).toEqual([]);

    const attempt = restored.state.attempts[0];
    expect(attempt.status).toBe("abandoned");
    if (attempt.status === "abandoned") {
      expect(attempt.endedAt).toBe("2027-01-11T11:05:00.000Z");
      expect(attempt.abandonReason).toBe(INTERRUPTED_ATTEMPT_ABANDON_REASON);
      expect(attempt.officialPointsAwarded).toBe(0);
      expect(attempt.redeemablePointsAwarded).toBe(0);
      expect(attempt.showcaseScore).toBe(0);
    }

    // Re-persisting recovered state makes subsequent refreshes completely idempotent
    persistSessionState(
      {
        presetId: restored.meta.presetId,
        activeDevPresetKey: restored.meta.activeDevPresetKey,
        state: restored.state,
        inventoryItems: restored.meta.inventoryItems,
        notifications: restored.meta.notifications,
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T11:05:01.000Z",
      },
      storage
    );
    const secondRefresh = hydrateSessionFromStorage("2027-01-11T11:06:00.000Z", storage);
    expect(secondRefresh.status).toBe("restored");
    if (secondRefresh.status === "restored") {
      expect(secondRefresh.recoveredInterruptedCount).toBe(0);
      expect(secondRefresh.state.attempts[0].endedAt).toBe("2027-01-11T11:05:00.000Z");
    }
  });

  it("9. recovers interrupted launched DECORATIVE attempts as abandoned with 0 showcase/points & preserves terminal attempts", () => {
    const initial = makePlayerSnapshot({ availableCredits: 0, officialPoints: 80, redeemablePoints: 40 });
    const baseState = createInitialLifecycleState(initial);

    const a1 = launchAttempt(baseState, {
      attemptId: "att-terminal-err",
      gameSlug: "quick-tap",
      runMode: "decorative",
      startedAt: "2027-01-11T12:00:00.000Z",
    });
    expect(a1.ok).toBe(true);
    if (!a1.ok) return;

    const errored = failLaunchedAttempt(a1.state, {
      attemptId: "att-terminal-err",
      endedAt: "2027-01-11T12:00:10.000Z",
      errorMessage: "Mock error",
    });
    expect(errored.ok).toBe(true);
    if (!errored.ok) return;

    const a2 = launchAttempt(errored.state, {
      attemptId: "att-terminal-abd",
      gameSlug: "quick-tap",
      runMode: "decorative",
      startedAt: "2027-01-11T12:01:00.000Z",
    });
    expect(a2.ok).toBe(true);
    if (!a2.ok) return;

    const manualAbd = abandonLaunchedAttempt(a2.state, {
      attemptId: "att-terminal-abd",
      endedAt: "2027-01-11T12:01:15.000Z",
      abandonReason: "User exited.",
    });
    expect(manualAbd.ok).toBe(true);
    if (!manualAbd.ok) return;

    const a3 = launchAttempt(manualAbd.state, {
      attemptId: "att-interrupted-dec",
      gameSlug: "tower-stack",
      runMode: "decorative",
      startedAt: "2027-01-11T12:02:00.000Z",
    });
    expect(a3.ok).toBe(true);
    if (!a3.ok) return;

    const a4 = launchAttempt(a3.state, {
      attemptId: "att-terminal-win",
      gameSlug: "sky-dash",
      runMode: "decorative",
      startedAt: "2027-01-11T12:02:10.000Z",
    });
    expect(a4.ok).toBe(true);
    if (!a4.ok) return;

    const completedTerminal = completeLaunchedAttempt(a4.state, {
      attemptId: "att-terminal-win",
      rawScore: 240,
      endedAt: "2027-01-11T12:02:30.000Z",
      activityId: "act-dec-win",
      gameTitle: "Skyline Glide",
    });
    expect(completedTerminal.ok).toBe(true);
    if (!completedTerminal.ok) return;

    const recovered = recoverInterruptedAttempts(
      completedTerminal.state,
      "2027-01-11T12:03:00.000Z"
    );
    expect(recovered.interruptedCount).toBe(1);
    expect(recovered.state.attempts[0]).toEqual(completedTerminal.state.attempts[0]);
    expect(recovered.state.attempts[1]).toEqual(completedTerminal.state.attempts[1]);
    expect(recovered.state.attempts[2].status).toBe("abandoned");
    expect(recovered.state.attempts[2].showcaseScore).toBe(0);
    expect(recovered.state.attempts[2].officialPointsAwarded).toBe(0);
    expect(recovered.state.attempts[2].redeemablePointsAwarded).toBe(0);
    expect(recovered.state.attempts[3]).toEqual(completedTerminal.state.attempts[3]);

    // Repeating recovery does not mutate any record
    const second = recoverInterruptedAttempts(recovered.state, "2027-01-11T12:04:00.000Z");
    expect(second.interruptedCount).toBe(0);
    expect(second.state).toEqual(recovered.state);
  });

  it("10. prevents re-settlement in createSessionCoordinator for restored terminal & recovered attempts", async () => {
    const storage = createMemoryStorage();
    const coordinator = createSessionCoordinator({
      authorizeLaunch: async (mode) => ({ grantedMode: mode }),
      processStoreRedemption: simulateMockStoreRedemption,
      onCommitLifecycleState: () => {},
      now: () => ({ nowMs: 1_700_000_000_000, iso: "2027-01-11T13:00:00.000Z" }),
    });

    coordinator.resetSession({
      snapshot: makePlayerSnapshot({ availableCredits: 3, officialPoints: 100 }),
    });
    const launched = await coordinator.launchGameAttempt("quick-tap", "credited");
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;

    // Persist mid-attempt
    persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: coordinator.getState(),
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T13:00:05.000Z",
      },
      storage
    );

    const hydrated = hydrateSessionFromStorage("2027-01-11T13:02:00.000Z", storage);
    expect(hydrated.status).toBe("restored");
    if (hydrated.status !== "restored") return;

    const freshCoordinator = createSessionCoordinator({
      authorizeLaunch: async (mode) => ({ grantedMode: mode }),
      processStoreRedemption: simulateMockStoreRedemption,
      onCommitLifecycleState: () => {},
      now: () => ({ nowMs: 1_700_000_010_000, iso: "2027-01-11T13:03:00.000Z" }),
    });
    freshCoordinator.resetSession({
      snapshot: hydrated.state.snapshot,
      attempts: hydrated.state.attempts,
      gameStatsBySlug: hydrated.state.gameStatsBySlug,
      recentActivity: hydrated.state.recentActivity,
    });

    const lateComplete = freshCoordinator.completeGameAttempt(launched.attemptId, 999);
    expect(lateComplete.ok).toBe(false);
    if (!lateComplete.ok) {
      expect(lateComplete.reason).toBe("attempt-already-settled");
      expect(lateComplete.existingStatus).toBe("abandoned");
    }

    const lateAbandon = freshCoordinator.abandonGameAttempt(launched.attemptId);
    expect(lateAbandon.ok).toBe(false);
    if (!lateAbandon.ok) {
      expect(lateAbandon.reason).toBe("attempt-already-settled");
      expect(lateAbandon.existingStatus).toBe("abandoned");
    }

    const lateFail = freshCoordinator.failGameAttempt(launched.attemptId);
    expect(lateFail.ok).toBe(false);
    if (!lateFail.ok) {
      expect(lateFail.reason).toBe("attempt-already-settled");
      expect(lateFail.existingStatus).toBe("abandoned");
    }
    expect(freshCoordinator.getState().snapshot.availableCredits).toBe(2);
    expect(freshCoordinator.getState().snapshot.balances.officialPoints).toBe(100);
  });

  it("11. enforces explicit guest marker on logout while retaining same-tab re-login namespace recovery", () => {
    const storage = createMemoryStorage();
    const reward = STORE_REWARD_CATALOGUE[0];
    const alice = makePlayerSnapshot({
      id: "stu-preview-alice",
      handle: "alice",
      officialPoints: 200,
      redeemablePoints: 500,
      availableCredits: 4,
    });
    const aliceNs = deriveSessionNamespace(alice, "authenticated")!;

    persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: createInitialLifecycleState(alice),
        inventoryItems: [
          {
            id: "inv-alice-1",
            rewardId: reward.id,
            title: reward.title,
            category: reward.inventoryCategory,
            statusLabel: "Redeemed",
            acquisitionMethod: "redeemable-points",
            acquiredAtLabel: "Jan 11",
          },
        ],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T14:00:00.000Z",
      },
      storage
    );

    // Logout sets active marker to explicit guest
    expect(persistGuestLogoutMarker(storage)).toBe(true);
    const afterRefreshWhileLoggedOut = hydrateSessionFromStorage(
      "2027-01-11T14:01:00.000Z",
      storage
    );
    expect(afterRefreshWhileLoggedOut.status).toBe("explicit-guest");

    // Re-logging in as Alice recovers her preserved namespace cleanly
    const reLogin = loadAndRecoverNamespace(aliceNs, "2027-01-11T14:02:00.000Z", storage);
    expect(reLogin.found).toBe(true);
    if (reLogin.found) {
      expect(reLogin.meta.inventoryItems[0]?.title).toBe(reward.title);
      expect(reLogin.state.snapshot.balances.officialPoints).toBe(200);

      // Re-persisting the restored session updates the active tab pointer away from guest
      const rePersisted = persistSessionState(
        {
          presetId: reLogin.meta.presetId,
          activeDevPresetKey: reLogin.meta.activeDevPresetKey,
          state: reLogin.state,
          inventoryItems: reLogin.meta.inventoryItems,
          notifications: reLogin.meta.notifications,
          isLeaderboardEmpty: reLogin.meta.isLeaderboardEmpty,
          isEventsEmpty: reLogin.meta.isEventsEmpty,
          savedAt: "2027-01-11T14:02:05.000Z",
        },
        storage
      );
      expect(rePersisted.ok).toBe(true);

      const afterRefreshPostReLogin = hydrateSessionFromStorage(
        "2027-01-11T14:02:30.000Z",
        storage
      );
      expect(afterRefreshPostReLogin.status).toBe("restored");
      if (afterRefreshPostReLogin.status === "restored") {
        expect(afterRefreshPostReLogin.state.snapshot.player?.handle).toBe("alice");
        expect(afterRefreshPostReLogin.meta.inventoryItems[0]?.title).toBe(reward.title);
      }
    }

    // Unauthenticated snapshots never write a player namespace
    expect(deriveSessionNamespace(UNAUTHENTICATED_SESSION_SNAPSHOT, "guest")).toBeNull();
    const guestPersist = persistSessionState(
      {
        presetId: "guest",
        activeDevPresetKey: "guest",
        state: createInitialLifecycleState(UNAUTHENTICATED_SESSION_SNAPSHOT),
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T14:03:00.000Z",
      },
      storage
    );
    expect(guestPersist.serialized).toBeNull();

    // removeSessionNamespace removes target key cleanly
    expect(removeSessionNamespace(aliceNs, storage)).toBe(true);
    expect(loadAndRecoverNamespace(aliceNs, "2027-01-11T14:04:00.000Z", storage).found).toBe(false);
  });

  it("12. degrades gracefully without throwing when sessionStorage is null or throws errors", () => {
    const throwingStorage: BrowserStorageLike = {
      getItem() {
        throw new Error("SecurityError: storage blocked");
      },
      setItem() {
        throw new Error("QuotaExceededError: storage full");
      },
      removeItem() {
        throw new Error("SecurityError: storage blocked");
      },
    };

    const sampleState = createInitialLifecycleState(makePlayerSnapshot());
    const payloadInput = {
      presetId: "authenticated",
      activeDevPresetKey: "authenticated",
      state: sampleState,
      inventoryItems: [],
      notifications: [],
      isLeaderboardEmpty: false,
      isEventsEmpty: false,
      savedAt: "2027-01-11T15:00:00.000Z",
    };

    expect(hydrateSessionFromStorage("2027-01-11T15:00:00.000Z", null).status).toBe("empty");
    expect(
      hydrateSessionFromStorage("2027-01-11T15:00:00.000Z", throwingStorage).status
    ).toBe("empty");
    expect(persistSessionState(payloadInput, null)).toEqual({
      ok: false,
      serialized: null,
    });
    expect(persistSessionState(payloadInput, throwingStorage)).toEqual({
      ok: false,
      serialized: null,
    });
    expect(persistGuestLogoutMarker(null)).toBe(false);
    expect(persistGuestLogoutMarker(throwingStorage)).toBe(false);
    expect(removeSessionNamespace("auth:stu-1:test", throwingStorage)).toBe(false);
    expect(
      loadAndRecoverNamespace("auth:stu-1:test", "2027-01-11T15:00:00.000Z", throwingStorage)
    ).toEqual({ found: false, corrupted: false });
  });

  it("13. enforces 4-Team character-to-Team persistence rules and rejects corrupted/contradictory stored assignments", () => {
    const storage = createMemoryStorage();

    // Valid Team 4 (nyx -> cobalt-crest) round-trips cleanly
    const team4Snapshot: PlayerSessionSnapshot = {
      ...makePlayerSnapshot({ id: "stu-team4-persist", handle: "team4_persist" }),
      player: {
        id: "stu-team4-persist",
        handle: "team4_persist",
        displayName: "Team 4 Persist",
        avatarSrc: "/assets/avatar-ranger.svg",
        characterId: "nyx",
        characterName: "Character D",
        factionId: "cobalt-crest",
        factionName: "Team 4",
        individualRank: null,
        factionContributionPoints: 140,
      },
    };
    const persistRes = persistSessionState(
      {
        presetId: "authenticated",
        activeDevPresetKey: "authenticated",
        state: createInitialLifecycleState(team4Snapshot),
        inventoryItems: [],
        notifications: [],
        isLeaderboardEmpty: false,
        isEventsEmpty: false,
        savedAt: "2027-01-11T16:00:00.000Z",
      },
      storage
    );
    expect(persistRes.ok).toBe(true);

    const hydratedTeam4 = hydrateSessionFromStorage("2027-01-11T16:01:00.000Z", storage);
    expect(hydratedTeam4.status).toBe("restored");
    if (hydratedTeam4.status === "restored") {
      expect(hydratedTeam4.state.snapshot.player?.characterId).toBe("nyx");
      expect(hydratedTeam4.state.snapshot.player?.factionId).toBe("cobalt-crest");
      expect(hydratedTeam4.state.snapshot.player?.factionName).toBe("Team 4");
    }

    const baseEnvelope = buildPersistedSessionEnvelope({
      presetId: "authenticated",
      activeDevPresetKey: "authenticated",
      state: createInitialLifecycleState(team4Snapshot),
      inventoryItems: [],
      notifications: [],
      isLeaderboardEmpty: false,
      isEventsEmpty: false,
      savedAt: "2027-01-11T16:02:00.000Z",
    })!;

    // Contradictory characterId <-> factionId pair must be rejected
    const mismatchedTeam = structuredClone(baseEnvelope) as unknown as {
      payload: { player: { characterId: string; factionId: string } };
    };
    mismatchedTeam.payload.player.characterId = "kaelen";
    mismatchedTeam.payload.player.factionId = "cobalt-crest";
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(mismatchedTeam)).ok).toBe(false);

    // Missing characterId on registered competitor must be rejected
    const missingChar = structuredClone(baseEnvelope) as unknown as {
      payload: { player: { characterId?: string } };
    };
    delete missingChar.payload.player.characterId;
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(missingChar)).ok).toBe(false);

    // Unknown characterId must be rejected
    const unknownChar = structuredClone(baseEnvelope) as unknown as {
      payload: { player: { characterId: string } };
    };
    unknownChar.payload.player.characterId = "phantom_hero";
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(unknownChar)).ok).toBe(false);

    // Unknown factionId must be rejected
    const unknownTeam = structuredClone(baseEnvelope) as unknown as {
      payload: { player: { factionId: string } };
    };
    unknownTeam.payload.player.factionId = "silver-order";
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(unknownTeam)).ok).toBe(false);

    // Team Pending label on an assigned character must be rejected
    const pendingLabel = structuredClone(baseEnvelope) as unknown as {
      payload: { player: { factionName: string } };
    };
    pendingLabel.payload.player.factionName = "Team Pending";
    expect(parseAndValidatePersistedEnvelope(JSON.stringify(pendingLabel)).ok).toBe(false);

    // Active namespace carrying corrupted assignment degrades to "corrupted" and cleans up
    const corruptNs = "auth:stu-corrupt:bad_team";
    const corruptKey = buildPersistedSessionKey(corruptNs);
    const corruptEnvelope = structuredClone(mismatchedTeam) as unknown as {
      namespace: string;
    };
    corruptEnvelope.namespace = corruptNs;
    storage.setRaw(
      ACTIVE_SESSION_NAMESPACE_KEY,
      JSON.stringify({
        schemaVersion: SESSION_STORAGE_SCHEMA_VERSION,
        mode: "namespace",
        namespace: corruptNs,
      })
    );
    storage.setRaw(corruptKey, JSON.stringify(corruptEnvelope));
    expect(hydrateSessionFromStorage("2027-01-11T16:03:00.000Z", storage).status).toBe("corrupted");
    expect(storage.getRaw(corruptKey)).toBeNull();
    expect(storage.getRaw(ACTIVE_SESSION_NAMESPACE_KEY)).toBeNull();
  });
});
