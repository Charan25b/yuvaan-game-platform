"use client";

import { LevelCapMeter } from "@/components/economy/LevelCapMeter";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { QrScanIcon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { formatNumber } from "@/lib/format";
import {
  getIllustrativeLevelTier,
  ILLUSTRATIVE_LEVEL_TIERS,
  LEVELS_QUEST_COPY,
} from "@/mock-data/fixtures/levels.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { GlobalLevel } from "@/types/platform";
import styles from "./LevelsQuestView.module.css";

export function LevelsQuestView() {
  const { snapshot, isLoading, openQrModal } = useMockSession();

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="55%" height="36px" />
        <SkeletonBlock width="100%" height="150px" />
        <SkeletonBlock width="100%" height="320px" />
      </div>
    );
  }

  const { isAuthenticated, levelInfo, balances } = snapshot;
  const { currentLevel, isCapReached, officialScoreCap, remainingCapRoom } = levelInfo;

  let nextUnlockMessage: string = LEVELS_QUEST_COPY.capGateRule;
  if (!isAuthenticated) {
    nextUnlockMessage =
      "Sign in to your student profile to track unlocked levels and scan physical campus QR codes.";
  } else if (currentLevel === 0) {
    const lvl1 = getIllustrativeLevelTier(1);
    nextUnlockMessage = `Ready for Level 1 QR: Scan Level 1 (${lvl1.title}) on campus to unlock Official Competition Points.`;
  } else if (officialScoreCap === null) {
    nextUnlockMessage =
      "Maximum tier unlocked: Level 6 removes the Official Competition Points cap across all mini-games.";
  } else if (isCapReached) {
    const nextLvl = Math.min(6, currentLevel + 1) as GlobalLevel;
    const nextTier = getIllustrativeLevelTier(nextLvl);
    nextUnlockMessage = `LVL ${currentLevel} cap reached! Ready to unlock Level ${nextLvl} (${nextTier.title}) via campus QR.`;
  } else {
    nextUnlockMessage = `Next QR locked until cap reached: Earn ${formatNumber(remainingCapRoom ?? 0)} more Official Competition Points (reach ${formatNumber(officialScoreCap)}) before scanning Level ${currentLevel + 1} QR.`;
  }

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{LEVELS_QUEST_COPY.eyebrow}</span>
        <h1 className={styles.title}>{LEVELS_QUEST_COPY.pageTitle}</h1>
        <p className={styles.subtitle}>{LEVELS_QUEST_COPY.pageSubtitle}</p>
      </header>

      <ComicPanelCard variant="elevated">
        {isAuthenticated ? (
          <div className={styles.summaryInner}>
            <LevelCapMeter
              levelInfo={levelInfo}
              officialPoints={balances.officialPoints}
              onScanQrClick={openQrModal}
              hideLevelsLink
            />
            <div
              className={`${styles.gateCallout} ${
                currentLevel === 0 || isCapReached ? styles.gateCalloutReady : ""
              }`.trim()}
              role="status"
            >
              {nextUnlockMessage}
            </div>
          </div>
        ) : (
          <div className={styles.guestSummary}>
            <div>
              <h2 className={styles.guestHeading}>Sign In to Track Quest Levels</h2>
              <p className={styles.guestText}>{nextUnlockMessage}</p>
            </div>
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
      </ComicPanelCard>

      <section className={styles.ruleStrip} aria-label="Progression and open access rules">
        <BadgePill tone="redeemable">Open Access &amp; Redeemable Active</BadgePill>
        <p className={styles.ruleText}>{LEVELS_QUEST_COPY.openAccessReminder}</p>
      </section>

      <section className={styles.ladderSection} aria-label="Global levels 0 to 6">
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Starting State &amp; Six Campus QR Tiers</h2>
          <span className={styles.sectionMeta}>Profile-wide progression</span>
        </div>

        <ol className={styles.ladderList}>
          {ILLUSTRATIVE_LEVEL_TIERS.map((tier) => {
            const isUnlocked = isAuthenticated && tier.level < currentLevel;
            const isCurrent = isAuthenticated && tier.level === currentLevel;
            const isNextLevel = isAuthenticated && tier.level === currentLevel + 1;
            const canUnlockNextNow =
              isNextLevel && (currentLevel === 0 || isCapReached);

            let stateTone: "default" | "official" | "redeemable" | "warning" | "success" | "info" =
              "default";
            let stateLabel = "Locked";

            if (!isAuthenticated) {
              stateTone = tier.level === 0 ? "info" : "default";
              stateLabel = tier.level === 0 ? "Starting State" : `Campus QR ${tier.level}`;
            } else if (isCurrent) {
              stateTone = tier.level === 0 ? "warning" : tier.illustrativeCap === null ? "success" : "official";
              stateLabel = "Current Level";
            } else if (isUnlocked) {
              stateTone = "success";
              stateLabel = tier.level === 0 ? "Starting State Cleared" : "Unlocked (Permanent)";
            } else if (canUnlockNextNow) {
              stateTone = "info";
              stateLabel = "Ready for QR Scan";
            } else if (isNextLevel) {
              stateTone = "warning";
              stateLabel = `Locked — Reach LVL ${currentLevel} Cap`;
            }

            return (
              <li
                key={tier.level}
                className={`${styles.tierCard} ${
                  isCurrent
                    ? styles.tierCurrent
                    : isUnlocked
                      ? styles.tierUnlocked
                      : styles.tierLocked
                }`.trim()}
              >
                <div className={styles.tierTop}>
                  <div className={styles.tierIdentity}>
                    <span
                      className={`${styles.levelBadge} ${
                        isCurrent
                          ? styles.levelBadgeCurrent
                          : isUnlocked
                            ? styles.levelBadgeUnlocked
                            : ""
                      }`.trim()}
                    >
                      LVL {tier.level}
                    </span>
                    <div>
                      <h3 className={styles.tierTitle}>{tier.title}</h3>
                      <span className={styles.tierKind}>
                        {tier.level === 0
                          ? "Initial Starting State"
                          : `Campus QR Level ${tier.level}`}
                      </span>
                    </div>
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
                          : `Illustrative Cap: ${formatNumber(tier.illustrativeCap)}`}
                    </BadgePill>
                  </div>
                </div>

                <p className={styles.tierSummary}>{tier.summary}</p>

                {isCurrent && tier.level > 0 && officialScoreCap !== null ? (
                  <p className={styles.currentRoomNote}>
                    Official Competition Points: {formatNumber(balances.officialPoints)} /{" "}
                    {formatNumber(officialScoreCap)} (
                    {formatNumber(remainingCapRoom ?? 0)} room left)
                  </p>
                ) : null}

                {canUnlockNextNow ? (
                  <div className={styles.tierActionRow}>
                    <Button size="sm" variant="coral" onClick={openQrModal}>
                      <QrScanIcon style={{ width: 15, height: 15 }} />
                      <span>Scan Level {tier.level} QR</span>
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>

      <footer className={styles.disclaimer}>{LEVELS_QUEST_COPY.illustrativeDisclaimer}</footer>
    </div>
  );
}
