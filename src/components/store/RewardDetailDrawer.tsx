"use client";

import gsap from "gsap";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CloseIcon, RedeemableGemIcon } from "@/components/ui/Icons";
import { REWARD_VOUCHER_COPY } from "@/constants/qrAndVouchers";
import { formatNumber } from "@/lib/format";
import { useModalAccessibility } from "@/lib/useModalAccessibility";
import { useReducedMotionPreference } from "@/lib/usePrefersReducedMotion";
import {
  getStoreAvailabilityTone,
  getStoreCopy,
} from "@/services/storeService";
import type {
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  StorePurchaseResult,
  StoreRewardItem,
} from "@/types/platform";
import styles from "./RewardDetailDrawer.module.css";

interface RewardDetailDrawerProps {
  reward: StoreRewardItem | null;
  snapshot: PlayerSessionSnapshot;
  reducedMotion: boolean;
  isSubmitting: boolean;
  lastResult: StorePurchaseResult | null;
  ownedCount: number;
  onClose: () => void;
  onRedeemPoints: (reward: StoreRewardItem) => void;
  onSimulateCashOrder: (reward: StoreRewardItem) => void;
  onOpenVoucher?: (item: OwnerInventoryItem) => void;
}

export function RewardDetailDrawer({
  reward,
  snapshot,
  reducedMotion: sessionReducedMotion,
  isSubmitting,
  lastResult,
  ownedCount,
  onClose,
  onRedeemPoints,
  onSimulateCashOrder,
  onOpenVoucher,
}: RewardDetailDrawerProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotionPreference(sessionReducedMotion);
  const storeCopy = getStoreCopy();

  useModalAccessibility({
    isOpen: Boolean(reward),
    containerRef: sheetRef,
    onClose,
    disableEscape: isSubmitting,
  });

  useEffect(() => {
    if (!reward || reducedMotion || !sheetRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        sheetRef.current,
        { y: 12 },
        { y: 0, duration: 0.16, ease: "power2.out" }
      );
    });

    return () => ctx.revert();
  }, [reward, reducedMotion]);

  if (!reward) {
    return null;
  }

  const isOutOfStock = reward.availability === "out-of-stock";
  const hasRedeemCost = reward.redeemableCost !== null;
  const userBalance = snapshot.balances.redeemablePoints;
  const isInsufficient =
    snapshot.isAuthenticated &&
    hasRedeemCost &&
    reward.redeemableCost !== null &&
    userBalance < reward.redeemableCost;
  const shortfall =
    isInsufficient && reward.redeemableCost !== null
      ? reward.redeemableCost - userBalance
      : 0;

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-drawer-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className={styles.sheet} ref={sheetRef}>
        <div className={styles.header}>
          <div className={styles.headerCopy}>
            <div className={styles.badgesRow}>
              <BadgePill tone="info">{reward.categoryLabel}</BadgePill>
              <BadgePill tone={getStoreAvailabilityTone(reward.availability)}>
                {reward.availabilityNote}
              </BadgePill>
              {ownedCount > 0 ? (
                <BadgePill tone="redeemable">
                  In Inventory: {ownedCount}
                </BadgePill>
              ) : null}
            </div>
            <h2 id="store-drawer-title" className={styles.title}>
              {reward.title}
            </h2>
            <p className={styles.desc}>{reward.shortDescription}</p>
          </div>

          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Close reward details"
            onClick={onClose}
          >
            <CloseIcon style={{ width: 18, height: 18 }} />
          </button>
        </div>

        <div className={styles.artFrame}>
          <Image
            src={reward.imageSrc}
            alt={reward.title}
            width={320}
            height={180}
            className={styles.artImg}
          />
        </div>

        <div className={styles.pricingBox}>
          <div className={styles.priceLine}>
            {reward.redeemableCost !== null ? (
              <span className={styles.redeemPrice}>
                <RedeemableGemIcon
                  style={{
                    width: 16,
                    height: 16,
                    display: "inline-block",
                    verticalAlign: "-2px",
                    marginRight: 6,
                  }}
                />
                {formatNumber(reward.redeemableCost)} Redeemable Game Points
              </span>
            ) : (
              <span className={styles.cashPrice}>Redeemable Points N/A</span>
            )}

            {reward.illustrativeCashPriceInr !== null ? (
              <span className={styles.cashPrice}>
                ₹{formatNumber(reward.illustrativeCashPriceInr)} (Cash Placeholder)
              </span>
            ) : null}
          </div>

          {snapshot.isAuthenticated ? (
            <p className={styles.balanceCompare}>
              Your Redeemable Balance:{" "}
              <strong>{formatNumber(userBalance)} pts</strong>
              {isInsufficient ? (
                <>
                  {" "}
                  —{" "}
                  <span className={styles.shortfallNote}>
                    Need {formatNumber(shortfall)} more Redeemable pts
                  </span>
                </>
              ) : null}
            </p>
          ) : (
            <p className={styles.balanceCompare}>
              Sign in with your student account to check balance and redeem rewards.
            </p>
          )}
          <p className={styles.disclaimer}>{storeCopy.officialExclusionNote}</p>
        </div>

        <div className={styles.sectionBox}>
          <span className={styles.sectionHeading}>Reward Details &amp; Terms</span>
          <ul className={styles.detailsList}>
            {reward.details.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>

        {isOutOfStock ? (
          <div className={styles.outOfStockBanner} role="status">
            <strong>Unavailable / Out of Stock (Mock):</strong> This item is
            currently unavailable for redemption or placeholder checkout.
          </div>
        ) : null}

        {lastResult ? (
          <div
            className={`${styles.resultBox} ${
              lastResult.status === "success"
                ? styles.resultSuccess
                : styles.resultWarn
            }`}
            role="status"
          >
            <p>{lastResult.message}</p>
            {lastResult.status === "success" ? (
              <div className={styles.actionRow}>
                {reward.inventoryCategory !== "Event Ticket" &&
                lastResult.newInventoryItem &&
                onOpenVoucher ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onOpenVoucher(lastResult.newInventoryItem!)}
                  >
                    {REWARD_VOUCHER_COPY.viewVoucherAction}
                  </Button>
                ) : null}
                <ButtonLink href="/profile" variant="redeemable" size="sm">
                  View in Profile Inventory
                </ButtonLink>
                {reward.inventoryCategory === "Event Ticket" ? (
                  <ButtonLink href="/tickets" variant="secondary" size="sm">
                    Open My Tickets
                  </ButtonLink>
                ) : null}
              </div>
            ) : lastResult.status === "insufficient-balance" ? (
              <div className={styles.actionRow}>
                <ButtonLink href="/arena" variant="primary" size="sm">
                  Earn Points in Arena
                </ButtonLink>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className={styles.actionsStack}>
          {!snapshot.isAuthenticated ? (
            <div className={styles.actionRow}>
              <ButtonLink
                href="/auth"
                variant="primary"
                size="md"
                className={styles.wrapActionBtn}
              >
                Log In / Register to Redeem
              </ButtonLink>
              <Button variant="ghost" size="md" onClick={onClose}>
                Close
              </Button>
            </div>
          ) : (
            <div className={styles.actionRow}>
              {hasRedeemCost && reward.redeemableCost !== null ? (
                <Button
                  variant={isOutOfStock ? "secondary" : "redeemable"}
                  size="md"
                  className={styles.wrapActionBtn}
                  disabled={isSubmitting || isOutOfStock}
                  onClick={() => onRedeemPoints(reward)}
                >
                  {isSubmitting
                    ? "Processing Mock Redemption..."
                    : isOutOfStock
                      ? "Out of Stock (Unavailable)"
                      : `Redeem for ${formatNumber(reward.redeemableCost)} Game Points`}
                </Button>
              ) : null}

              {reward.illustrativeCashPriceInr !== null ? (
                <Button
                  variant="secondary"
                  size="md"
                  className={styles.wrapActionBtn}
                  disabled={isSubmitting || isOutOfStock}
                  onClick={() => onSimulateCashOrder(reward)}
                >
                  {isSubmitting
                    ? "Simulating..."
                    : `Simulate Cash Order (₹${formatNumber(reward.illustrativeCashPriceInr)} Placeholder)`}
                </Button>
              ) : null}

              <Button variant="ghost" size="md" onClick={onClose}>
                Close
              </Button>
            </div>
          )}

          {reward.illustrativeCashPriceInr !== null ? (
            <p className={styles.disclaimer}>{storeCopy.realMoneyDisclaimer}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
