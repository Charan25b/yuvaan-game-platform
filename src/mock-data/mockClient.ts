import { QR_SCANNER_COPY } from "@/constants/qrAndVouchers";
import { formatLevelContextTag, formatNumber } from "@/lib/format";
import { classifyQrPayload, validateQrInput } from "@/lib/qrClassifier";
import { MOCK_AUTH_CONFIG } from "@/mock-data/fixtures/auth.fixture";
import { getIllustrativeLevelTier } from "@/mock-data/fixtures/levels.fixture";
import {
  MOCK_AVATAR_OPTIONS,
  MOCK_CHARACTER_OPTIONS,
  MOCK_TAKEN_HANDLES,
} from "@/mock-data/fixtures/onboarding.fixture";
import type {
  GameRunMode,
  GlobalLevel,
  MockRunOutcomeSummary,
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  QrScanResult,
  StorePurchaseResult,
  StoreRewardItem,
} from "@/types/platform";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function validateMockCollegeEmail(email: string): string | null {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) {
    return "Enter your college email address.";
  }

  const basicEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!basicEmailPattern.test(trimmed)) {
    return "Enter a valid email address format.";
  }

  const domain = trimmed.split("@")[1] ?? "";
  const isApproved = MOCK_AUTH_CONFIG.approvedDomains.some(
    (allowed) => domain === allowed || domain.endsWith(`.${allowed}`)
  );

  if (!isApproved) {
    return `Use an approved college domain (mock expects @${MOCK_AUTH_CONFIG.approvedDomains.join(", @")}).`;
  }

  return null;
}

export function validateMockHandleFormat(rawHandle: string): string | null {
  const clean = rawHandle.trim().toLowerCase();
  if (!clean) {
    return "Choose a player handle.";
  }
  if (clean.length < 3 || clean.length > 18) {
    return "Handle must be between 3 and 18 characters.";
  }
  if (!/^[a-z0-9_]+$/.test(clean)) {
    return "Use only lowercase letters, numbers, and underscores.";
  }
  return null;
}

/**
 * Simulates async network/connectivity verification when refreshing session state.
 */
export async function simulateMockConnectivityCheck(
  shouldFail = false
): Promise<void> {
  await wait(shouldFail ? 650 : 260);

  if (shouldFail) {
    throw new Error("Simulated campus network timeout. Please retry.");
  }
}

export async function simulateMockQrProbe(
  qrPayload: string,
  snapshot: PlayerSessionSnapshot,
  forceFailure = false
): Promise<QrScanResult> {
  await wait(380);

  const normalized = qrPayload.trim().toUpperCase();
  const isDevScanErr =
    process.env.NODE_ENV === "development" && normalized === "SCAN-ERR";
  if (forceFailure || isDevScanErr) {
    return {
      status: "scanning-error",
      message:
        "Unable to read campus QR (simulated scan error). Check alignment and try again.",
    };
  }

  const shape = validateQrInput(qrPayload);
  if (!shape.valid) {
    return {
      status: "invalid",
      message:
        shape.reason === "oversized"
          ? QR_SCANNER_COPY.oversizedCodeError
          : QR_SCANNER_COPY.invalidMessage,
    };
  }

  const classification = classifyQrPayload(shape.trimmed);
  if (classification.kind === "ticket") {
    return {
      status: "event-ticket",
      message: QR_SCANNER_COPY.ticketDetectedMessage,
    };
  }

  if (!snapshot.isAuthenticated) {
    return {
      status: "invalid",
      message: "Sign in to your student pass before unlocking campus QR levels.",
    };
  }

  if (classification.kind !== "quest") {
    return {
      status: "invalid",
      message: QR_SCANNER_COPY.invalidMessage,
    };
  }

  const scannedLevel = classification.level;
  const { currentLevel, officialScoreCap, remainingCapRoom, isCapReached } =
    snapshot.levelInfo;

  if (scannedLevel <= currentLevel) {
    return {
      status: "already-unlocked",
      scannedLevel,
      message: `${formatLevelContextTag(scannedLevel, getIllustrativeLevelTier(scannedLevel).title)} is already permanently unlocked on your profile.`,
    };
  }

  const expectedNext = Math.min(6, currentLevel + 1) as GlobalLevel;
  if (scannedLevel > expectedNext) {
    return {
      status: "cap-not-reached",
      scannedLevel,
      message: `Unlock ${formatLevelContextTag(expectedNext, getIllustrativeLevelTier(expectedNext).title)} first before scanning Level ${scannedLevel} QR.`,
    };
  }

  if (currentLevel > 0 && !isCapReached) {
    const capText = formatNumber(officialScoreCap ?? 0);
    const roomText = formatNumber(remainingCapRoom ?? 0);
    return {
      status: "cap-not-reached",
      scannedLevel,
      message: `Reach your LVL ${currentLevel} Official Competition Points cap (${capText} pts — ${roomText} room left) before unlocking Level ${scannedLevel}.`,
    };
  }

  const prevTier = getIllustrativeLevelTier(currentLevel);
  const nextTier = getIllustrativeLevelTier(scannedLevel);
  const newRemainingCapRoom =
    nextTier.illustrativeCap === null
      ? null
      : Math.max(0, nextTier.illustrativeCap - snapshot.balances.officialPoints);

  const nextLabel = formatLevelContextTag(scannedLevel, nextTier.title);

  return {
    status: "valid-unlock",
    scannedLevel,
    previousLevel: currentLevel,
    unlockedLevel: scannedLevel,
    unlockedTitle: nextTier.title,
    previousCap: prevTier.illustrativeCap,
    newCap: nextTier.illustrativeCap,
    newRemainingCapRoom,
    message:
      nextTier.illustrativeCap === null
        ? `${nextLabel} unlocked! Official Competition Points are now uncapped.`
        : `${nextLabel} unlocked! Official cap raised to an illustrative ${formatNumber(nextTier.illustrativeCap)} points.`,
  };
}

export async function simulateMockLogin(
  email: string,
  credential: string,
  forceFailure = false
): Promise<PlayerSessionSnapshot> {
  await wait(450);

  if (forceFailure) {
    throw new Error("Unable to reach sign-in service (simulated campus connectivity issue).");
  }

  const emailError = validateMockCollegeEmail(email);
  if (emailError) {
    throw new Error(emailError);
  }

  if (credential.trim().length < 4) {
    throw new Error("Enter at least 4 characters for this mock credential check.");
  }

  const trimmedEmail = email.trim().toLowerCase();
  const localPart = (trimmedEmail.split("@")[0] ?? "student")
    .replace(/[^a-z0-9_]/g, "_")
    .slice(0, 18);
  const displaySlug = localPart || "student";

  return {
    isAuthenticated: true,
    hasCompletedOnboarding: true,
    player: {
      id: `stu-preview-${displaySlug}`,
      handle: displaySlug,
      displayName: `${displaySlug} (Preview)`,
      avatarSrc: "/assets/avatar-adventurer.svg",
      email: trimmedEmail,
      factionId: null,
      factionName: "Team Pending",
      individualRank: null,
      factionContributionPoints: 0,
    },
    balances: {
      officialPoints: 0,
      redeemablePoints: 0,
    },
    availableCredits: 3,
    levelInfo: {
      currentLevel: 0,
      levelTitle: getIllustrativeLevelTier(0).title,
      officialScoreCap: 0,
      remainingCapRoom: 0,
      isCapReached: false,
      isOfficialScoringUnlocked: false,
    },
  };
}

export async function simulateMockRegister(
  email: string,
  credential: string,
  confirmCredential: string,
  forceFailure = false
): Promise<PlayerSessionSnapshot> {
  await wait(520);

  if (forceFailure) {
    throw new Error("Unable to create account right now (simulated connectivity issue).");
  }

  const emailError = validateMockCollegeEmail(email);
  if (emailError) {
    throw new Error(emailError);
  }

  if (credential.trim().length < 6) {
    throw new Error("Use at least 6 characters for your credential.");
  }

  if (credential !== confirmCredential) {
    throw new Error("Credentials do not match.");
  }

  const localHandle = (email.trim().split("@")[0] ?? "new_player")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .slice(0, 18);

  return {
    isAuthenticated: true,
    hasCompletedOnboarding: false,
    player: {
      id: "stu-mock-new",
      handle: localHandle || "new_player",
      displayName: localHandle || "New Player",
      avatarSrc: "/assets/avatar-adventurer.svg",
      email: email.trim().toLowerCase(),
      factionId: null,
      factionName: "Team Pending",
      individualRank: null,
      factionContributionPoints: 0,
    },
    balances: {
      officialPoints: 0,
      redeemablePoints: 0,
    },
    availableCredits: 3,
    levelInfo: {
      currentLevel: 0,
      levelTitle: getIllustrativeLevelTier(0).title,
      officialScoreCap: 0,
      remainingCapRoom: 0,
      isCapReached: false,
      isOfficialScoringUnlocked: false,
    },
  };
}

export async function simulateMockPasswordReset(
  email: string,
  forceFailure = false
): Promise<{ message: string }> {
  await wait(480);

  if (forceFailure) {
    throw new Error("Could not send simulated reset request (campus network timeout).");
  }

  const emailError = validateMockCollegeEmail(email);
  if (emailError) {
    throw new Error(emailError);
  }

  return {
    message: `Simulated reset instructions prepared for ${email.trim().toLowerCase()}. No real email is sent in mock mode.`,
  };
}

export async function simulateMockHandleAvailability(
  rawHandle: string,
  forceFailure = false
): Promise<{ available: boolean; normalizedHandle: string; message: string }> {
  await wait(340);

  if (forceFailure) {
    throw new Error("Unable to check handle availability (simulated network issue).");
  }

  const formatError = validateMockHandleFormat(rawHandle);
  if (formatError) {
    throw new Error(formatError);
  }

  const normalized = rawHandle.trim().toLowerCase();
  const isTaken = (MOCK_TAKEN_HANDLES as readonly string[]).includes(normalized);

  return {
    available: !isTaken,
    normalizedHandle: normalized,
    message: isTaken
      ? `@${normalized} is already taken in mock roster.`
      : `@${normalized} is available.`,
  };
}

export async function simulateMockCompleteOnboarding(
  input: {
    displayName: string;
    handle: string;
    avatarId: string;
    characterId: string;
    email?: string;
  },
  forceFailure = false
): Promise<PlayerSessionSnapshot> {
  await wait(520);

  if (forceFailure) {
    throw new Error("Could not finish onboarding (simulated campus connectivity issue).");
  }

  const cleanName = input.displayName.trim();
  if (cleanName.length < 2 || cleanName.length > 24) {
    throw new Error("Display name must be between 2 and 24 characters.");
  }

  const availability = await simulateMockHandleAvailability(input.handle, false);
  if (!availability.available) {
    throw new Error(availability.message);
  }

  const avatar =
    MOCK_AVATAR_OPTIONS.find((item) => item.id === input.avatarId) ??
    MOCK_AVATAR_OPTIONS[0];
  const character =
    MOCK_CHARACTER_OPTIONS.find((item) => item.id === input.characterId) ??
    MOCK_CHARACTER_OPTIONS[0];

  return {
    isAuthenticated: true,
    hasCompletedOnboarding: true,
    player: {
      id: "stu-mock-onboarded",
      handle: availability.normalizedHandle,
      displayName: cleanName,
      avatarSrc: avatar.src,
      characterId: character.id,
      characterName: character.name,
      email: input.email,
      factionId: null,
      factionName: "Team Pending",
      individualRank: null,
      factionContributionPoints: 0,
    },
    balances: {
      officialPoints: 0,
      redeemablePoints: 0,
    },
    availableCredits: 3,
    levelInfo: {
      currentLevel: 0,
      levelTitle: getIllustrativeLevelTier(0).title,
      officialScoreCap: 0,
      remainingCapRoom: 0,
      isCapReached: false,
      isOfficialScoringUnlocked: false,
    },
  };
}

export async function simulateMockAttemptLaunch(
  mode: GameRunMode,
  snapshot: PlayerSessionSnapshot
): Promise<{ grantedMode: GameRunMode }> {
  await wait(160);

  if (mode === "credited" && (!snapshot.isAuthenticated || snapshot.availableCredits <= 0)) {
    throw new Error("A credited attempt requires sign-in and at least 1 Game Credit.");
  }

  return { grantedMode: mode };
}

/**
 * Produces strictly separated illustrative outcome statuses without inventing
 * conversion formulas, multipliers, or cap overflow rules ([OPEN DECISION]).
 */
export function buildMockRunOutcome(
  snapshot: PlayerSessionSnapshot,
  rawRunScore: number,
  runMode: GameRunMode
): MockRunOutcomeSummary {
  const { isAuthenticated, levelInfo, availableCredits } = snapshot;
  const formattedScore = formatNumber(rawRunScore);
  const nextQrLevel =
    levelInfo.currentLevel === 0 ? 1 : Math.min(6, levelInfo.currentLevel + 1);

  if (!isAuthenticated) {
    return {
      runMode: "decorative",
      rawRunScore,
      officialStatusLabel: "0 pts (Sign In Required)",
      officialDetail:
        "Logged-out runs cannot earn Official Competition Points. Log in and scan a campus QR first.",
      redeemableStatusLabel: "0 pts (Sign In Required)",
      redeemableDetail:
        "Logged-out runs cannot earn Redeemable Game Points.",
      decorativeStatusLabel: `${formattedScore} Preview Score`,
      decorativeDetail:
        "Guest Decorative preview only — sign in to save personal progress.",
      needsQrScan: false,
      nextQrLevel: null,
      creditsRemainingAfterRun: 0,
    };
  }

  if (runMode === "decorative") {
    return {
      runMode: "decorative",
      rawRunScore,
      officialStatusLabel: "0 pts (Decorative Mode)",
      officialDetail:
        "Decorative runs earn 0 Official Competition Points and consume 0 Game Credits.",
      redeemableStatusLabel: "0 pts (Decorative Mode)",
      redeemableDetail:
        "Decorative runs earn 0 Redeemable Game Points.",
      decorativeStatusLabel: `${formattedScore} Showcase Score`,
      decorativeDetail:
        "Recorded as a Decorative / Showcase Score run only (balances unchanged).",
      needsQrScan: levelInfo.currentLevel === 0 || levelInfo.isCapReached,
      nextQrLevel:
        levelInfo.currentLevel === 0 || levelInfo.isCapReached ? nextQrLevel : null,
      creditsRemainingAfterRun: availableCredits,
    };
  }

  let officialStatusLabel = `Eligible (Mock Credited — LVL ${levelInfo.currentLevel})`;
  let officialDetail = `Credited attempt finished with ${formatNumber(levelInfo.remainingCapRoom ?? 0)} pts cap room open (LVL ${levelInfo.currentLevel}). Exact point calculation remains [OPEN DECISION].`;
  let needsQrScan = false;

  if (levelInfo.currentLevel === 0) {
    officialStatusLabel = "0 pts (Level 0)";
    officialDetail =
      "Level 0 runs earn 0 Official Competition Points. Return to Arena and scan a Level 1 QR before playing.";
    needsQrScan = true;
  } else if (levelInfo.isCapReached) {
    officialStatusLabel = "0 pts (Cap Reached)";
    officialDetail = `LVL ${levelInfo.currentLevel} cap (${formatNumber(levelInfo.officialScoreCap ?? 0)}) reached. Return to Arena to scan Level ${nextQrLevel} QR.`;
    needsQrScan = true;
  } else if (levelInfo.officialScoreCap === null) {
    officialStatusLabel = "Eligible (Mock Credited — Uncapped)";
    officialDetail =
      "Credited attempt finished at Level 6 (uncapped Official Competition eligibility). Exact scoring formula remains [OPEN DECISION].";
  }

  return {
    runMode: "credited",
    rawRunScore,
    officialStatusLabel,
    officialDetail,
    redeemableStatusLabel: "Eligible (Credited Run)",
    redeemableDetail:
      "Credited attempt finished (QR unlocking not required). Final Redeemable Game Points earning rate remains [OPEN DECISION].",
    decorativeStatusLabel: `${formattedScore} Raw Run Score`,
    decorativeDetail:
      "Raw in-run showcase score from this temporary mock test session.",
    needsQrScan,
    nextQrLevel: needsQrScan ? nextQrLevel : null,
    creditsRemainingAfterRun: availableCredits,
  };
}

/**
 * Simulates Game Store reward redemption or illustrative cash-order placement.
 * Strictly affects Redeemable Game Points only; never touches Official Points or Credits.
 */
export async function simulateMockStoreRedemption(
  reward: StoreRewardItem,
  snapshot: PlayerSessionSnapshot,
  method: "redeemable-points" | "real-money-placeholder"
): Promise<StorePurchaseResult> {
  await wait(320);

  if (!snapshot.isAuthenticated || !snapshot.player) {
    return {
      status: "unauthenticated",
      message:
        "Sign in with a student account first to redeem rewards or initiate a placeholder order.",
    };
  }

  if (reward.availability === "out-of-stock") {
    return {
      status: "out-of-stock",
      message: `${reward.title} is currently out of stock (mock) and cannot be redeemed.`,
    };
  }

  if (method === "redeemable-points") {
    if (reward.redeemableCost === null) {
      return {
        status: "error",
        message: "This item does not have a Redeemable Game Points cost.",
      };
    }

    if (snapshot.balances.redeemablePoints < reward.redeemableCost) {
      const shortfall = reward.redeemableCost - snapshot.balances.redeemablePoints;
      return {
        status: "insufficient-balance",
        message: `Insufficient Redeemable Game Points — you need ${formatNumber(shortfall)} more Redeemable Game Points (Official Points cannot be spent).`,
      };
    }

    const updatedRedeemablePoints =
      snapshot.balances.redeemablePoints - reward.redeemableCost;
    const isTicket = reward.inventoryCategory === "Event Ticket";
    const newInventoryItem: OwnerInventoryItem = {
      id: `inv-${reward.id}-${Date.now()}`,
      rewardId: reward.id,
      title: reward.title,
      category: reward.inventoryCategory,
      statusLabel: isTicket ? "Pass Issued (No QR)" : "Redeemed (Mock)",
      acquisitionMethod: "redeemable-points",
      acquiredAtLabel: "Just now (Mock)",
      detailNote: isTicket
        ? "Placeholder Event Ticket logged in inventory; ticket QR generation deferred."
        : `Redeemed for ${formatNumber(reward.redeemableCost)} Redeemable Game Points (illustrative).`,
    };

    return {
      status: "success",
      message: `Mock redemption complete: ${reward.title} added to your Profile Inventory.`,
      updatedRedeemablePoints,
      newInventoryItem,
    };
  }

  if (reward.illustrativeCashPriceInr === null) {
    return {
      status: "error",
      message: "Real-money placeholder checkout is not configured for this reward.",
    };
  }

  const placeholderItem: OwnerInventoryItem = {
    id: `inv-cash-${reward.id}-${Date.now()}`,
    rewardId: reward.id,
    title: reward.title,
    category: reward.inventoryCategory,
    statusLabel: "Placeholder Cash Order",
    acquisitionMethod: "real-money-placeholder",
    acquiredAtLabel: "Just now (Placeholder)",
    detailNote: `Simulated ₹${formatNumber(reward.illustrativeCashPriceInr)} placeholder order — no payment processed ([OPEN DECISION]).`,
  };

  return {
    status: "success",
    message: `Placeholder real-money order initiated for ${reward.title} (₹${formatNumber(reward.illustrativeCashPriceInr)}, no real payment processed) and logged in your Profile Inventory.`,
    updatedRedeemablePoints: snapshot.balances.redeemablePoints,
    newInventoryItem: placeholderItem,
  };
}
