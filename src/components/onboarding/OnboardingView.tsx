"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { AlertIcon } from "@/components/ui/Icons";
import { ProgressMeter } from "@/components/ui/ProgressMeter";
import { DEV_PRESETS } from "@/mock-data/fixtures/devPresets.fixture";
import {
  MOCK_AVATAR_OPTIONS,
  MOCK_CHARACTER_OPTIONS,
  ONBOARDING_FACTION_NOTE,
} from "@/mock-data/fixtures/onboarding.fixture";
import {
  simulateMockCompleteOnboarding,
  simulateMockHandleAvailability,
  validateMockHandleFormat,
} from "@/mock-data/mockClient";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./OnboardingView.module.css";

type OnboardingStep = 1 | 2 | 3;

export function OnboardingView() {
  const router = useRouter();
  const { presetId, snapshot, completeMockOnboarding } = useMockSession();

  const initialName =
    snapshot.player && !snapshot.hasCompletedOnboarding ? snapshot.player.displayName : "";
  const initialHandle =
    snapshot.player && !snapshot.hasCompletedOnboarding ? snapshot.player.handle : "";

  const [step, setStep] = useState<OnboardingStep>(1);
  const [displayName, setDisplayName] = useState(initialName);
  const [handle, setHandle] = useState(initialHandle);
  const [avatarId, setAvatarId] = useState<string>(MOCK_AVATAR_OPTIONS[0].id);
  const [characterId, setCharacterId] = useState<string>(MOCK_CHARACTER_OPTIONS[0].id);

  const [isCheckingHandle, setIsCheckingHandle] = useState(false);
  const [handleStatus, setHandleStatus] = useState<{
    available: boolean;
    message: string;
  } | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);

  const forceNetworkFail = DEV_PRESETS[presetId].simulateNetworkFailure;

  const selectedAvatar =
    MOCK_AVATAR_OPTIONS.find((item) => item.id === avatarId) ?? MOCK_AVATAR_OPTIONS[0];
  const selectedCharacter =
    MOCK_CHARACTER_OPTIONS.find((item) => item.id === characterId) ??
    MOCK_CHARACTER_OPTIONS[0];

  const handleCheckAvailability = async (): Promise<boolean> => {
    if (isCheckingHandle) {
      return false;
    }

    const formatError = validateMockHandleFormat(handle);
    if (formatError) {
      setHandleStatus({ available: false, message: formatError });
      return false;
    }

    setIsCheckingHandle(true);
    setStepError(null);

    try {
      const result = await simulateMockHandleAvailability(handle, forceNetworkFail);
      setHandle(result.normalizedHandle);
      setHandleStatus({ available: result.available, message: result.message });
      return result.available;
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Could not verify handle availability.";
      setHandleStatus({ available: false, message: msg });
      return false;
    } finally {
      setIsCheckingHandle(false);
    }
  };

  const handleStepOneContinue = async () => {
    setStepError(null);
    const trimmedName = displayName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 24) {
      setStepError("Display name must be between 2 and 24 characters.");
      return;
    }

    const available = await handleCheckAvailability();
    if (!available) {
      setStepError("Resolve handle availability before continuing.");
      return;
    }

    setStep(2);
  };

  const handleConfirmOnboarding = async () => {
    if (isCompleting) {
      return;
    }

    setIsCompleting(true);
    setStepError(null);

    try {
      const nextSnapshot = await simulateMockCompleteOnboarding(
        {
          displayName,
          handle,
          avatarId,
          characterId,
        },
        forceNetworkFail
      );
      completeMockOnboarding(nextSnapshot);
      router.push("/");
    } catch (error) {
      setStepError(
        error instanceof Error ? error.message : "Unable to save player pass."
      );
    } finally {
      setIsCompleting(false);
    }
  };

  return (
    <div className={styles.stack}>
      <ComicPanelCard>
        <div className={styles.stack}>
          <div>
            <div className={styles.stepMeta}>
              <span>Step {step} of 3</span>
              <span>
                {step === 1
                  ? "Player Identity"
                  : step === 2
                    ? "Character"
                    : "Confirmation"}
              </span>
            </div>
            <div style={{ marginTop: "0.45rem" }}>
              <ProgressMeter
                value={step}
                max={3}
                tone="primary"
                label={`Onboarding step ${step} of 3`}
              />
            </div>
          </div>

          <div className={styles.headingBlock}>
            <h1 className={styles.title}>
              {step === 1
                ? "Create Your Identity"
                : step === 2
                  ? "Select Your Character"
                  : "Confirm Your Pass"}
            </h1>
            <p className={styles.subtitle}>
              {step === 1
                ? "Set your player name, handle, and avatar."
                : step === 2
                  ? "Pick an original Yuvaan character placeholder to represent you."
                  : "Review your profile before entering Game Home at Level 0."}
            </p>
          </div>

          {stepError ? (
            <div className={styles.alertError} role="alert">
              <AlertIcon style={{ width: 17, height: 17, flexShrink: 0 }} />
              <span>{stepError}</span>
            </div>
          ) : null}

          {step === 1 ? (
            <div className={styles.stack}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="onboard-display-name">
                  Display Name
                </label>
                <input
                  id="onboard-display-name"
                  type="text"
                  maxLength={24}
                  className={styles.input}
                  placeholder="e.g., Riya Sharma"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={isCheckingHandle}
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="onboard-handle">
                  Player Handle
                </label>
                <div className={styles.handleRow}>
                  <div className={styles.handlePrefixWrap}>
                    <span className={styles.atPrefix} aria-hidden="true">
                      @
                    </span>
                    <input
                      id="onboard-handle"
                      type="text"
                      maxLength={18}
                      className={`${styles.input} ${styles.handleInput}`}
                      placeholder="cipher_fox"
                      value={handle}
                      onChange={(e) => {
                        setHandle(e.target.value.toLowerCase());
                        setHandleStatus(null);
                      }}
                      disabled={isCheckingHandle}
                    />
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => void handleCheckAvailability()}
                    disabled={isCheckingHandle}
                  >
                    {isCheckingHandle ? "Checking..." : "Check"}
                  </Button>
                </div>
                {handleStatus ? (
                  <span
                    className={handleStatus.available ? styles.statusGood : styles.statusBad}
                    role="status"
                  >
                    {handleStatus.message}
                  </span>
                ) : (
                  <span className={styles.helperText}>
                    3–18 characters (lowercase letters, numbers, underscores).
                  </span>
                )}
              </div>

              <div className={styles.field}>
                <span className={styles.label}>Select Avatar</span>
                <div className={styles.avatarGrid} role="radiogroup" aria-label="Avatar choices">
                  {MOCK_AVATAR_OPTIONS.map((avatar) => {
                    const selected = avatar.id === avatarId;
                    return (
                      <button
                        key={avatar.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`${styles.choiceCard} ${selected ? styles.choiceCardActive : ""}`}
                        onClick={() => setAvatarId(avatar.id)}
                      >
                        <Image src={avatar.src} alt={avatar.label} width={44} height={44} />
                        <span className={styles.choiceLabel}>{avatar.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={isCheckingHandle}
                onClick={() => void handleStepOneContinue()}
              >
                {isCheckingHandle ? "Checking Handle..." : "Next: Choose Character"}
              </Button>
            </div>
          ) : null}

          {step === 2 ? (
            <div className={styles.stack}>
              <div
                className={styles.characterGrid}
                role="radiogroup"
                aria-label="Yuvaan character choices"
              >
                {MOCK_CHARACTER_OPTIONS.map((char) => {
                  const selected = char.id === characterId;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`${styles.charCard} ${selected ? styles.charCardActive : ""}`}
                      onClick={() => setCharacterId(char.id)}
                    >
                      <Image
                        src={char.artworkSrc}
                        alt={char.name}
                        width={42}
                        height={42}
                      />
                      <div className={styles.charMeta}>
                        <span className={styles.charName}>{char.name}</span>
                        <span className={styles.charRole}>{char.archetype}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className={styles.detailBox}>
                <Image
                  src={selectedCharacter.artworkSrc}
                  alt={selectedCharacter.name}
                  width={52}
                  height={52}
                />
                <div>
                  <BadgePill tone="info">{selectedCharacter.archetype}</BadgePill>
                  <p className={styles.detailDesc}>{selectedCharacter.shortDescription}</p>
                </div>
              </div>

              <p className={styles.factionNote}>{ONBOARDING_FACTION_NOTE}</p>

              <div className={styles.actionsRow}>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStepError(null);
                    setStep(1);
                  }}
                >
                  Back
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    setStepError(null);
                    setStep(3);
                  }}
                >
                  Review Pass
                </Button>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className={styles.stack}>
              <div className={styles.summaryBlock}>
                <div className={styles.summaryRow}>
                  <div className={styles.summaryIdentity}>
                    <Image
                      src={selectedAvatar.src}
                      alt={selectedAvatar.label}
                      width={52}
                      height={52}
                    />
                    <div>
                      <strong>{displayName.trim()}</strong>
                      <div className={styles.summaryHandle}>@{handle.trim().toLowerCase()}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.editLink}
                    onClick={() => {
                      setStepError(null);
                      setStep(1);
                    }}
                    disabled={isCompleting}
                  >
                    Edit
                  </button>
                </div>

                <div className={styles.summaryRow}>
                  <div className={styles.summaryIdentity}>
                    <Image
                      src={selectedCharacter.artworkSrc}
                      alt={selectedCharacter.name}
                      width={44}
                      height={44}
                    />
                    <div>
                      <strong>{selectedCharacter.name}</strong>
                      <div className={styles.summaryHandle}>{selectedCharacter.archetype}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.editLink}
                    onClick={() => {
                      setStepError(null);
                      setStep(2);
                    }}
                    disabled={isCompleting}
                  >
                    Edit
                  </button>
                </div>

                <div className={styles.standingGrid}>
                  <div className={styles.standingCell}>
                    <span className={styles.standingLabel}>Starting Level</span>
                    <strong>LVL 0 — Campus Drifter</strong>
                  </div>
                  <div className={styles.standingCell}>
                    <span className={styles.standingLabel}>Faction</span>
                    <strong>Pending (TBD)</strong>
                  </div>
                  <div className={styles.standingCell}>
                    <span className={styles.standingLabel}>Official Points</span>
                    <span className={styles.standingValOfficial}>0</span>
                  </div>
                  <div className={styles.standingCell}>
                    <span className={styles.standingLabel}>Redeemable Points</span>
                    <span className={styles.standingValRedeemable}>0</span>
                  </div>
                </div>
              </div>

              <div className={styles.actionsRow}>
                <Button
                  variant="secondary"
                  disabled={isCompleting}
                  onClick={() => {
                    setStepError(null);
                    setStep(2);
                  }}
                >
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  disabled={isCompleting}
                  onClick={() => void handleConfirmOnboarding()}
                >
                  {isCompleting ? "Saving Pass..." : "Confirm & Enter"}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </ComicPanelCard>

      <div className={styles.footerLinks}>
        <Link href="/auth" className={styles.footerLink}>
          ← Back to Auth Gate
        </Link>
        <Link href="/" className={styles.footerLink}>
          Preview Game Home
        </Link>
      </div>
    </div>
  );
}
