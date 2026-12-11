"use client";

import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import {
  OfficialPointsMark,
  RedeemableCoinMark,
  ShowcaseStarMark,
} from "@/components/ui/Icons";
import { formatNumber } from "@/lib/format";
import type { GameRunMode, MockRunOutcomeSummary } from "@/types/platform";
import styles from "./PostGameResults.module.css";

interface PostGameResultsProps {
  gameTitle: string;
  outcome: MockRunOutcomeSummary;
  urlForcedDecorative: boolean;
  isAuthenticated: boolean;
  availableCredits: number;
  isLaunchingReplay: boolean;
  onPlayAgain: (mode: GameRunMode) => void;
}

export function PostGameResults({
  gameTitle,
  outcome,
  urlForcedDecorative,
  isAuthenticated,
  availableCredits,
  isLaunchingReplay,
  onPlayAgain,
}: PostGameResultsProps) {
  const isCreditedRun = outcome.runMode === "credited";
  const canReplayCredited = isAuthenticated && !urlForcedDecorative && availableCredits > 0;

  return (
    <section className={styles.panel} aria-label="Post-game results">
      <div className={styles.topHeader}>
        <BadgePill tone={isCreditedRun ? "official" : "default"}>
          {isCreditedRun ? "Credited Attempt Complete" : "Decorative Run Complete"}
        </BadgePill>
        <BadgePill tone="info">Credits Remaining: {availableCredits}</BadgePill>
      </div>

      <div className={styles.titleBlock}>
        <h2 className={styles.heading}>{gameTitle} — Results</h2>
        <div className={styles.rawScoreCard}>
          <span className={styles.rawLabel}>Raw Run Score</span>
          <strong className={styles.rawValue}>{formatNumber(outcome.rawRunScore)}</strong>
        </div>
      </div>

      <div className={styles.outcomesGrid} aria-label="Separated point outcomes">
        <div className={`${styles.outcomeCard} ${styles.officialCard}`}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleWrap}>
              <OfficialPointsMark className={styles.cardIcon} />
              <h3 className={styles.cardTitle}>Official Competition Points</h3>
            </div>
            <span className={styles.cardStatus}>{outcome.officialStatusLabel}</span>
          </div>
          <p className={styles.cardDetail}>{outcome.officialDetail}</p>
        </div>

        <div className={`${styles.outcomeCard} ${styles.redeemableCard}`}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleWrap}>
              <RedeemableCoinMark className={styles.cardIcon} />
              <h3 className={styles.cardTitle}>Redeemable Game Points</h3>
            </div>
            <span className={styles.cardStatus}>{outcome.redeemableStatusLabel}</span>
          </div>
          <p className={styles.cardDetail}>{outcome.redeemableDetail}</p>
        </div>

        <div className={`${styles.outcomeCard} ${styles.decorativeCard}`}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleWrap}>
              <ShowcaseStarMark className={styles.cardIcon} />
              <h3 className={styles.cardTitle}>Decorative / Showcase Score</h3>
            </div>
            <span className={styles.cardStatus}>{outcome.decorativeStatusLabel}</span>
          </div>
          <p className={styles.cardDetail}>{outcome.decorativeDetail}</p>
        </div>
      </div>

      {outcome.needsQrScan && outcome.nextQrLevel !== null ? (
        <div className={styles.qrNotice} role="status">
          <strong>Need Level {outcome.nextQrLevel} QR?</strong>
          <span>
            {" "}
            Return to the Arena to open the Campus QR Scanner and unlock Official Competition
            Points.
          </span>
        </div>
      ) : null}

      {urlForcedDecorative && isAuthenticated && availableCredits > 0 ? (
        <p className={styles.decorativeLockNote}>
          Opened via Decorative URL (<code>?mode=decorative</code>). Replays stay in Decorative
          Mode—return to the Arena to start a credited attempt.
        </p>
      ) : null}

      <div className={styles.actions}>
        {!isAuthenticated ? (
          <>
            <ButtonLink href="/auth" variant="primary" size="md">
              Log In for Credited Play
            </ButtonLink>
            <Button
              variant="secondary"
              size="md"
              disabled={isLaunchingReplay}
              onClick={() => onPlayAgain("decorative")}
            >
              {isLaunchingReplay ? "Starting..." : "Play Decorative Again"}
            </Button>
          </>
        ) : canReplayCredited ? (
          <>
            <Button
              variant="primary"
              size="md"
              isLoading={isLaunchingReplay}
              onClick={() => onPlayAgain("credited")}
            >
              {isLaunchingReplay ? "Starting..." : "Play Again (Uses 1 Credit)"}
            </Button>
            <Button
              variant="ghost"
              size="md"
              disabled={isLaunchingReplay}
              onClick={() => onPlayAgain("decorative")}
            >
              Replay Decorative Mode
            </Button>
          </>
        ) : (
          <Button
            variant="primary"
            size="md"
            isLoading={isLaunchingReplay}
            onClick={() => onPlayAgain("decorative")}
          >
            {isLaunchingReplay ? "Starting..." : "Play Again (Decorative Mode)"}
          </Button>
        )}

        <ButtonLink
          href="/arena"
          variant={outcome.needsQrScan ? "coral" : "secondary"}
          size="md"
        >
          {outcome.needsQrScan && outcome.nextQrLevel !== null
            ? `Return to Arena (Scan Level ${outcome.nextQrLevel} QR)`
            : "Return to Arena"}
        </ButtonLink>
      </div>
    </section>
  );
}
