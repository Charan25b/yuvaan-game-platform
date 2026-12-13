"use client";

import { LevelSeal } from "@/components/economy/LevelSeal";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
import { ProgressMeter } from "@/components/ui/ProgressMeter";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { formatLevelContextTag, formatNumber } from "@/lib/format";
import {
  getLevelQuestData,
  getLevelTierMetadata,
} from "@/services/sessionService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { GlobalLevel } from "@/types/platform";
import styles from "./LevelsQuestView.module.css";

export function LevelsQuestView() {
  const { snapshot, isLoading, openQrModal } = useMockSession();
  const { tiers: levelTiers, copy: levelsCopy } = getLevelQuestData();

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="58%" height="40px" />
        <div className={styles.questLayout}>
          <SkeletonBlock width="100%" height="260px" />
          <SkeletonBlock width="100%" height="360px" />
        </div>
      </div>
    );
  }

  const { isAuthenticated, levelInfo, balances } = snapshot;
  const { currentLevel, levelTitle, isCapReached, officialScoreCap, remainingCapRoom } =
    levelInfo;

  let nextUnlockMessage: string = levelsCopy.capGateRule;
  if (!isAuthenticated) {
    nextUnlockMessage =
      "Sign in to your student profile to track unlocked levels and scan physical campus QR codes.";
  } else if (currentLevel === 0) {
    const lvl1 = getLevelTierMetadata(1);
    nextUnlockMessage = `Ready to unlock ${lvl1.title}: Scan Level 0 QR on campus to enable Official Competition Points.`;
  } else if (officialScoreCap === null) {
    nextUnlockMessage =
      "Maximum tier unlocked: Level 6 removes the Official Competition Points cap across all mini-games.";
  } else if (isCapReached) {
    const nextLvl = Math.min(6, currentLevel + 1) as GlobalLevel;
    const nextTier = getLevelTierMetadata(nextLvl);
    nextUnlockMessage = `LVL ${currentLevel} cap reached! Scan Level ${currentLevel} QR on campus to unlock ${formatLevelContextTag(nextLvl, nextTier.title)}.`;
  } else {
    nextUnlockMessage = `Next QR locked until cap reached: Earn ${formatNumber(remainingCapRoom ?? 0)} more Official Competition Points (reach ${formatNumber(officialScoreCap)}) before scanning Level ${currentLevel} QR for Level ${currentLevel + 1}.`;
  }

  const isNextQrReady = isAuthenticated && (currentLevel === 0 || isCapReached) && currentLevel < 6;

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <span className={styles.eyebrow}>{levelsCopy.eyebrow}</span>
          <h1 className={styles.title}>{levelsCopy.pageTitle}</h1>
          <p className={styles.subtitle}>{levelsCopy.pageSubtitle}</p>
        </div>

        <div className={styles.headerCta}>
          {isAuthenticated ? (
            <Button
              size="md"
              variant={isNextQrReady ? "coral" : "primary"}
              onClick={openQrModal}
              trailingIcon={<Icon name="qr" size={16} />}
              className={styles.headerScanBtn}
            >
              {isNextQrReady
                ? `Scan Level ${currentLevel} QR`
                : "Open QR Scanner"}
            </Button>
          ) : (
            <ButtonLink href="/auth" size="md" variant="primary" className={styles.headerScanBtn}>
              Log In to Unlock Levels
            </ButtonLink>
          )}
        </div>
      </header>

      <div className={styles.questLayout}>
        {/* Left Sticky Command Console */}
        <aside className={styles.consoleCol} aria-label="Current quest standing and rules">
          <div
            className={`${styles.consolePanel} ${
              !isAuthenticated
                ? styles.consoleGuest
                : officialScoreCap === null
                  ? styles.consoleMax
                  : currentLevel === 0
                    ? styles.consoleZero
                    : styles.consoleGold
            }`.trim()}
          >
            {isAuthenticated ? (
              <>
                <div className={styles.consoleTop}>
                  <LevelSeal
                    level={currentLevel}
                    state={isNextQrReady ? "qr-ready" : "current"}
                    size="lg"
                    showPrefix
                  />

                  <div className={styles.consoleIdentity}>
                    <BadgePill
                      tone={
                        officialScoreCap === null
                          ? "success"
                          : isNextQrReady
                            ? "qr-ready"
                            : "official"
                      }
                    >
                      {officialScoreCap === null
                        ? "Uncapped Scoring"
                        : currentLevel === 0
                          ? "Official Locked (LVL 0)"
                          : isCapReached
                            ? "Cap Reached — QR Ready"
                            : "Official Scoring Active"}
                    </BadgePill>
                    <h2 className={styles.consoleTitle}>{levelTitle}</h2>
                  </div>
                </div>

                {officialScoreCap !== null && currentLevel > 0 ? (
                  <div className={styles.consoleProgress}>
                    <div className={styles.consoleProgressMeta}>
                      <span>Official Cap Progress</span>
                      <strong className="tabular-nums">
                        {formatNumber(balances.officialPoints)} /{" "}
                        {formatNumber(officialScoreCap)}
                      </strong>
                    </div>
                    <ProgressMeter
                      value={balances.officialPoints}
                      max={officialScoreCap}
                      tone="official"
                      label="Official Competition Points cap progress"
                    />
                  </div>
                ) : null}

                {/* Compact 7-node mini rail overview */}
                <div className={styles.miniStops} aria-label="Level tiers overview 0 to 6">
                  {levelTiers.map((tier) => {
                    const cleared = tier.level < currentLevel;
                    const current = tier.level === currentLevel;
                    return (
                      <span
                        key={tier.level}
                        className={`${styles.miniStop} ${
                          current
                            ? styles.miniStopCurrent
                            : cleared
                              ? styles.miniStopCleared
                              : styles.miniStopLocked
                        }`.trim()}
                        title={formatLevelContextTag(tier.level, tier.title)}
                      >
                        {tier.level}
                      </span>
                    );
                  })}
                </div>

                <div
                  className={`${styles.gateCallout} ${
                    isNextQrReady ? styles.gateCalloutReady : ""
                  }`.trim()}
                  role="status"
                >
                  {nextUnlockMessage}
                </div>

                <Button
                  size="sm"
                  variant={isNextQrReady ? "coral" : "secondary"}
                  fullWidth
                  trailingIcon={<Icon name="qr" size={14} />}
                  onClick={openQrModal}
                >
                  Open Campus QR Scanner
                </Button>
              </>
            ) : (
              <div className={styles.guestBox}>
                <BadgePill tone="info">Guest Preview</BadgePill>
                <h2 className={styles.consoleTitle}>Sign In to Track Quest Levels</h2>
                <p className={styles.guestText}>{nextUnlockMessage}</p>
                <div className={styles.guestActions}>
                  <ButtonLink href="/auth" variant="primary" size="sm">
                    Log In
                  </ButtonLink>
                  <ButtonLink href="/arena" variant="secondary" size="sm">
                    Explore Arena
                  </ButtonLink>
                </div>
              </div>
            )}
          </div>

          <section
            className={styles.openAccessNote}
            aria-label="Open access and redeemable points guarantee"
          >
            <BadgePill tone="redeemable">Open Access Active</BadgePill>
            <p className={styles.openAccessText}>{levelsCopy.openAccessReminder}</p>
          </section>
        </aside>

        {/* Right Connected Vertical Spine Progression Trail */}
        <section className={styles.trailCol} aria-label="Global levels 0 to 6">
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Campus Quest Trail (LVL 0–6)</h2>
            <span className={styles.sectionMeta}>Permanent profile-wide unlocks</span>
          </div>

          <ol className={styles.questTrack}>
            {levelTiers.map((tier) => {
              const isUnlocked = isAuthenticated && tier.level < currentLevel;
              const isCurrent = isAuthenticated && tier.level === currentLevel;
              const isNextLevel = isAuthenticated && tier.level === currentLevel + 1;
              const canUnlockNextNow =
                isNextLevel && (currentLevel === 0 || isCapReached);

              let stateTone: "default" | "official" | "redeemable" | "warning" | "success" | "info" | "qr-ready" =
                "default";
              let stateLabel = "Locked";

              if (!isAuthenticated) {
                stateTone = tier.level === 0 ? "info" : "default";
                stateLabel = tier.level === 0 ? "Starting State" : `Via Level ${tier.level - 1} QR`;
              } else if (isCurrent) {
                stateTone =
                  tier.level === 0
                    ? "qr-ready"
                    : tier.illustrativeCap === null
                      ? "success"
                      : "official";
                stateLabel = "Current Tier";
              } else if (isUnlocked) {
                stateTone = "success";
                stateLabel = tier.level === 0 ? "Starting State Cleared" : "Unlocked";
              } else if (canUnlockNextNow) {
                stateTone = "qr-ready";
                stateLabel = "Ready for QR Scan";
              } else if (isNextLevel) {
                stateTone = "default";
                stateLabel = `Reach LVL ${currentLevel} Cap`;
              }

              const nodeStateClass = isUnlocked
                ? styles.nodeCleared
                : isCurrent
                  ? styles.nodeCurrent
                  : canUnlockNextNow
                    ? styles.nodeReady
                    : styles.nodeLocked;

              const panelStateClass = isUnlocked
                ? styles.tierCleared
                : isCurrent
                  ? tier.level === 6
                    ? styles.tierCurrentMax
                    : styles.tierCurrent
                  : canUnlockNextNow
                    ? styles.tierReady
                    : styles.tierLocked;

              return (
                <li
                  key={tier.level}
                  className={`${styles.trackStop} ${
                    isUnlocked ? styles.trackStopCleared : ""
                  }`.trim()}
                >
                  <div className={styles.spineMarkerCol} aria-hidden="true">
                    <span className={`${styles.spineNode} ${nodeStateClass}`.trim()}>
                      {isUnlocked ? <Icon name="check" size={16} /> : tier.level}
                    </span>
                  </div>

                  <div className={`${styles.tierPanel} ${panelStateClass}`.trim()}>
                    <div className={styles.tierHeader}>
                      <div className={styles.tierNameGroup}>
                        <span className={styles.tierCode}>LVL {tier.level}</span>
                        <h3 className={styles.tierTitle}>{tier.title}</h3>
                      </div>

                      <div className={styles.tierBadges}>
                        <BadgePill tone={stateTone}>{stateLabel}</BadgePill>
                        <BadgePill
                          tone={
                            tier.illustrativeCap === null
                              ? "success"
                              : tier.illustrativeCap === 0
                                ? "default"
                                : "official"
                          }
                        >
                          {tier.illustrativeCap === null
                            ? "Uncapped Official Points"
                            : tier.illustrativeCap === 0
                              ? "0 Official Cap"
                              : `Cap: ${formatNumber(tier.illustrativeCap)}`}
                        </BadgePill>
                      </div>
                    </div>

                    <p className={styles.tierSummary}>{tier.summary}</p>

                    {isCurrent && tier.level > 0 && officialScoreCap !== null ? (
                      <div className={styles.currentRoomBar}>
                        <span>
                          Official:{" "}
                          <strong className="tabular-nums">
                            {formatNumber(balances.officialPoints)} /{" "}
                            {formatNumber(officialScoreCap)}
                          </strong>
                        </span>
                        <span className="tabular-nums">
                          {isCapReached
                            ? "0 room left"
                            : `${formatNumber(remainingCapRoom ?? 0)} room left`}
                        </span>
                      </div>
                    ) : null}

                    {canUnlockNextNow ? (
                      <div className={styles.tierActionRow}>
                        <Button
                          size="sm"
                          variant="coral"
                          onClick={openQrModal}
                          trailingIcon={<Icon name="qr" size={14} />}
                        >
                          Scan Level {currentLevel} QR
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <footer className={styles.disclaimer}>{levelsCopy.illustrativeDisclaimer}</footer>
    </div>
  );
}
