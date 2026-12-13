"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { AlertIcon, Icon } from "@/components/ui/Icons";
import { ProgressMeter } from "@/components/ui/ProgressMeter";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { formatTeamDisplayName } from "@/lib/format";
import {
  checkPlayerHandleAvailability,
  completeStudentOnboarding,
  getOnboardingCatalog,
  getOrganizerAssignedPreview,
  validateHandleFormat,
} from "@/services/authService";
import { getLevelTierMetadata } from "@/services/sessionService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { FactionSummary, FantasyCharacterOption } from "@/types/platform";
import styles from "./OnboardingView.module.css";

type OnboardingStep = 1 | 2;

export function OnboardingView() {
  const { snapshot, isLoading } = useMockSession();

  if (isLoading) {
    return (
      <div className={styles.stack} aria-busy="true" aria-label="Loading onboarding session">
        <ComicPanelCard>
          <div className={styles.stack}>
            <SkeletonBlock width="42%" height="20px" />
            <SkeletonBlock width="68%" height="34px" />
            <SkeletonBlock width="100%" height="140px" />
          </div>
        </ComicPanelCard>
      </div>
    );
  }

  if (!snapshot.isAuthenticated || !snapshot.player) {
    return (
      <div className={styles.stack}>
        <ComicPanelCard>
          <div className={styles.stack}>
            <div className={styles.headingBlock}>
              <div>
                <BadgePill tone="warning">Student Account Required</BadgePill>
              </div>
              <h1 className={styles.title}>Sign In Before Onboarding</h1>
              <p className={styles.subtitle}>
                Register or log in with your student pass first before creating your Yuvaan player identity.
              </p>
            </div>
            <div className={styles.actionsRow}>
              <ButtonLink href="/auth" variant="primary" size="md">
                Go to Sign In / Register
              </ButtonLink>
              <ButtonLink href="/" variant="secondary" size="md">
                Preview Game Home
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      </div>
    );
  }

  if (snapshot.hasCompletedOnboarding) {
    return (
      <div className={styles.stack}>
        <ComicPanelCard>
          <div className={styles.stack}>
            <div className={styles.headingBlock}>
              <div>
                <BadgePill tone="success">Pass Active</BadgePill>
              </div>
              <h1 className={styles.title}>Onboarding Already Complete</h1>
              <p className={styles.subtitle}>
                Signed in as <strong>{snapshot.player.displayName}</strong> (@{snapshot.player.handle}).
              </p>
            </div>
            <div className={styles.actionsRow}>
              <ButtonLink href="/" variant="primary" size="md">
                Go to Game Home
              </ButtonLink>
              <ButtonLink href="/profile" variant="secondary" size="md">
                Open My Profile
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      </div>
    );
  }

  const wizardKey = `${snapshot.player.id}:${snapshot.player.handle}`;
  return <OnboardingWizardInner key={wizardKey} />;
}

function OnboardingWizardInner() {
  const router = useRouter();
  const {
    snapshot,
    isSimulatedNetworkFailure,
    completeMockOnboarding,
  } = useMockSession();

  const { avatars, assignmentNote } = getOnboardingCatalog();

  const initialName =
    snapshot.player && !snapshot.hasCompletedOnboarding ? snapshot.player.displayName : "";
  const initialHandle =
    snapshot.player && !snapshot.hasCompletedOnboarding ? snapshot.player.handle : "";

  const [step, setStep] = useState<OnboardingStep>(1);
  const [displayName, setDisplayName] = useState(initialName);
  const [handle, setHandle] = useState(initialHandle);
  const [avatarId, setAvatarId] = useState<string>(avatars[0].id);

  const [isCheckingHandle, setIsCheckingHandle] = useState(false);
  const [handleStatus, setHandleStatus] = useState<{
    available: boolean;
    message: string;
  } | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);

  const forceNetworkFail = isSimulatedNetworkFailure;

  const selectedAvatar =
    avatars.find((item) => item.id === avatarId) ?? avatars[0];

  let assignedPreview: {
    character: FantasyCharacterOption;
    team: FactionSummary;
  } | null = null;
  let assignmentError: string | null = null;

  try {
    const resolved = getOrganizerAssignedPreview({
      email: snapshot.player?.email,
      playerId: snapshot.player?.id,
    });
    if (
      snapshot.player?.characterId &&
      snapshot.player.characterId !== resolved.character.id
    ) {
      assignmentError = `Account character "${snapshot.player.characterId}" contradicts organizer assignment "${resolved.character.id}".`;
    } else if (
      snapshot.player?.factionId &&
      snapshot.player.factionId !== resolved.team.id
    ) {
      assignmentError = `Account Team "${snapshot.player.factionId}" contradicts derived Team "${resolved.team.id}".`;
    } else {
      assignedPreview = resolved;
    }
  } catch (error) {
    assignmentError =
      error instanceof Error
        ? error.message
        : "No organizer character assignment found for this student account.";
  }

  if (!assignedPreview || assignmentError) {
    return (
      <div className={styles.stack}>
        <ComicPanelCard>
          <div className={styles.stack}>
            <div className={styles.headingBlock}>
              <div>
                <BadgePill tone="danger">Assignment Required</BadgePill>
              </div>
              <h1 className={styles.title}>Organizer Assignment Unavailable</h1>
              <p className={styles.subtitle}>
                {assignmentError ??
                  "Your student account does not have a valid organizer character and Team assignment."}
              </p>
            </div>
            <div className={styles.actionsRow}>
              <ButtonLink href="/auth" variant="primary" size="md">
                Back to Sign In
              </ButtonLink>
              <ButtonLink href="/" variant="secondary" size="md">
                Preview Game Home
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      </div>
    );
  }

  const assignedCharacter = assignedPreview.character;
  const assignedTeam = assignedPreview.team;
  const assignedTeamLabel = formatTeamDisplayName(assignedTeam.name);

  const handleCheckAvailability = async (): Promise<boolean> => {
    if (isCheckingHandle) {
      return false;
    }

    const formatError = validateHandleFormat(handle);
    if (formatError) {
      setHandleStatus({ available: false, message: formatError });
      return false;
    }

    setIsCheckingHandle(true);
    setStepError(null);

    try {
      const result = await checkPlayerHandleAvailability(handle, forceNetworkFail);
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
      const nextSnapshot = await completeStudentOnboarding(
        {
          displayName,
          handle,
          avatarId,
          email: snapshot.player?.email,
          playerId: snapshot.player?.id,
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
              <span>Step {step} of 2</span>
              <span>{step === 1 ? "Player Identity" : "Confirmation"}</span>
            </div>
            <div style={{ marginTop: "0.45rem" }}>
              <ProgressMeter
                value={step}
                max={2}
                tone="primary"
                label={`Onboarding step ${step} of 2`}
              />
            </div>
          </div>

          <div className={styles.headingBlock}>
            <h1 className={styles.title}>
              {step === 1 ? "Create Your Identity" : "Confirm Your Pass"}
            </h1>
            <p className={styles.subtitle}>
              {step === 1
                ? "Set your display name, handle, and avatar."
                : "Review your identity and organizer-assigned character and Team."}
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
                  placeholder="e.g., Player 18"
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
                      placeholder="player_handle"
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
                  {avatars.map((avatar) => {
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

              <p className={styles.factionNote}>{assignmentNote}</p>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={isCheckingHandle}
                onClick={() => void handleStepOneContinue()}
              >
                {isCheckingHandle ? "Checking Handle..." : "Next: Review Pass"}
              </Button>
            </div>
          ) : null}

          {step === 2 ? (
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
                      src={assignedCharacter.artworkSrc}
                      alt={assignedCharacter.name}
                      width={44}
                      height={44}
                    />
                    <div>
                      <strong>{assignedCharacter.name}</strong>
                      <div className={styles.summaryHandle}>
                        {assignedCharacter.archetype} · Organizer Assigned
                      </div>
                    </div>
                  </div>
                  <BadgePill tone="info">{assignedTeamLabel}</BadgePill>
                </div>

                <div className={styles.detailBox}>
                  <Image
                    src={assignedTeam.crestSrc}
                    alt={`${assignedTeamLabel} crest`}
                    width={42}
                    height={42}
                  />
                  <div>
                    <BadgePill tone="default">
                      Derived from {assignedCharacter.name}
                    </BadgePill>
                    <p className={styles.detailDesc}>{assignedCharacter.shortDescription}</p>
                  </div>
                </div>

                <div className={styles.standingGrid}>
                  <div className={styles.standingCell}>
                    <span className={styles.standingLabel}>Starting Level</span>
                    <strong>{getLevelTierMetadata(0).title}</strong>
                  </div>
                  <div className={styles.standingCell}>
                    <span className={styles.standingLabel}>Assigned Team</span>
                    <strong>{assignedTeamLabel}</strong>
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

              <p className={styles.factionNote}>{assignmentNote}</p>

              <div className={styles.actionsRow}>
                <Button
                  variant="secondary"
                  disabled={isCompleting}
                  onClick={() => {
                    setStepError(null);
                    setStep(1);
                  }}
                >
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  isLoading={isCompleting}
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
          <Icon name="arrow-left" size={15} />
          <span>Back to Auth Gate</span>
        </Link>
        <Link href="/" className={styles.footerLink}>
          Preview Game Home
        </Link>
      </div>
    </div>
  );
}
