"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { RewardDetailDrawer } from "@/components/store/RewardDetailDrawer";
import { RewardVoucherDrawer } from "@/components/store/RewardVoucherDrawer";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import {
  Icon,
  OfficialShieldIcon,
  RedeemableGemIcon,
  StoreIcon,
} from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { formatNumber } from "@/lib/format";
import {
  getStoreAvailabilityTone,
  getStoreCatalogData,
} from "@/services/storeService";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type {
  OwnerInventoryItem,
  StoreCategoryId,
  StorePurchaseResult,
  StoreRewardItem,
} from "@/types/platform";
import styles from "./StoreView.module.css";

export function StoreView() {
  const {
    snapshot,
    inventoryItems,
    isLoading,
    reducedMotion,
    redeemStoreReward,
  } = useMockSession();

  const {
    copy: storeCopy,
    categories: storeCategories,
    rewards: storeCatalogue,
  } = getStoreCatalogData();

  const [activeCategory, setActiveCategory] = useState<StoreCategoryId>("all");
  const [selectedReward, setSelectedReward] = useState<StoreRewardItem | null>(
    null
  );
  const [activeVoucherItem, setActiveVoucherItem] =
    useState<OwnerInventoryItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<StorePurchaseResult | null>(null);
  const isSubmittingRef = useRef(false);

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="45%" height="36px" />
        <SkeletonBlock width="100%" height="130px" />
        <SkeletonBlock width="100%" height="56px" />
        <SkeletonBlock width="100%" height="300px" />
      </div>
    );
  }

  const featuredRewards = storeCatalogue.filter((item) => item.isFeatured);
  const filteredRewards =
    activeCategory === "all"
      ? storeCatalogue
      : storeCatalogue.filter((item) => item.category === activeCategory);

  const countOwned = (rewardId: string) =>
    inventoryItems.filter((item) => item.rewardId === rewardId).length;

  const openRewardDetail = (reward: StoreRewardItem) => {
    setLastResult(null);
    setSelectedReward(reward);
  };

  const handleCloseDrawer = () => {
    if (isSubmitting) {
      return;
    }
    setSelectedReward(null);
    setLastResult(null);
  };

  const handleOpenVoucherFromResult = (item: OwnerInventoryItem) => {
    setSelectedReward(null);
    setLastResult(null);
    setActiveVoucherItem(item);
  };

  const handleRedeemPoints = async (reward: StoreRewardItem) => {
    if (isSubmittingRef.current || isSubmitting) {
      return;
    }
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const outcome = await redeemStoreReward(reward, "redeemable-points");
      setLastResult(outcome);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSimulateCashOrder = async (reward: StoreRewardItem) => {
    if (isSubmittingRef.current || isSubmitting) {
      return;
    }
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const outcome = await redeemStoreReward(reward, "real-money-placeholder");
      setLastResult(outcome);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{storeCopy.eyebrow}</span>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{storeCopy.title}</h1>
          <BadgePill tone="redeemable">
            <StoreIcon style={{ width: 13, height: 13 }} />
            <span>Open at Every Level</span>
          </BadgePill>
        </div>
        <p className={styles.subtitle}>{storeCopy.subtitle}</p>
      </header>

      <ComicPanelCard variant="accent">
        <div className={styles.balancePanel}>
          <div className={styles.balanceTop}>
            <div className={styles.balancePrimary}>
              <span className={styles.balanceKicker}>
                Available Store Currency
              </span>
              {snapshot.isAuthenticated ? (
                <div className={styles.balanceValueRow}>
                  <span className={styles.balanceValue}>
                    <RedeemableGemIcon
                      style={{
                        width: 22,
                        height: 22,
                        display: "inline-block",
                        verticalAlign: "-3px",
                        marginRight: 8,
                      }}
                    />
                    {formatNumber(snapshot.balances.redeemablePoints)} pts
                  </span>
                  <BadgePill tone="redeemable">Redeemable Game Points</BadgePill>
                </div>
              ) : (
                <div className={styles.balanceValueRow}>
                  <span className={styles.balanceValue}>Guest Preview</span>
                  <BadgePill tone="warning">Sign In to Redeem</BadgePill>
                </div>
              )}
            </div>

            <div className={styles.balanceMetaCol}>
              {snapshot.isAuthenticated ? (
                <>
                  <div className={styles.officialSeparatePill}>
                    <OfficialShieldIcon style={{ width: 14, height: 14 }} />
                    <span>
                      Official Points:{" "}
                      {formatNumber(snapshot.balances.officialPoints)} (Not
                      Spendable)
                    </span>
                  </div>
                  <div className={styles.balanceActions}>
                    <ButtonLink href="/profile" variant="secondary" size="sm">
                      Inventory ({inventoryItems.length})
                    </ButtonLink>
                    <ButtonLink
                      href="/arena"
                      variant="primary"
                      size="sm"
                      trailingIcon={<Icon name="arrow-right" size={16} />}
                    >
                      Earn More in Arena
                    </ButtonLink>
                  </div>
                </>
              ) : (
                <div className={styles.balanceActions}>
                  <ButtonLink href="/auth" variant="primary" size="sm">
                    Log In / Register
                  </ButtonLink>
                  <ButtonLink href="/arena" variant="secondary" size="sm">
                    Preview Arena
                  </ButtonLink>
                </div>
              )}
            </div>
          </div>

          <p className={styles.noteLine}>{storeCopy.officialExclusionNote}</p>
        </div>
      </ComicPanelCard>

      {featuredRewards.length > 0 ? (
        <section className={styles.section} aria-label="Featured rewards">
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Featured Rewards</h2>
            <span className={styles.sectionHint}>
              Illustrative fest merchandise, sponsor perks &amp; showcase passes
            </span>
          </div>

          <div className={styles.cardsGrid}>
            {featuredRewards.map((reward) => {
              const owned = countOwned(reward.id);
              return (
                <ComicPanelCard key={reward.id} variant="elevated">
                  <div className={styles.rewardCardInner}>
                    <div className={styles.cardTop}>
                      <div className={styles.thumbWrap}>
                        <Image
                          src={reward.imageSrc}
                          alt={reward.title}
                          width={320}
                          height={180}
                          className={styles.thumbImg}
                        />
                      </div>
                      <div className={styles.badgesRow}>
                        <BadgePill tone="info">{reward.categoryLabel}</BadgePill>
                        <BadgePill tone={getStoreAvailabilityTone(reward.availability)}>
                          {reward.availabilityNote}
                        </BadgePill>
                        {owned > 0 ? (
                          <BadgePill tone="redeemable">Owned: {owned}</BadgePill>
                        ) : null}
                      </div>
                      <h3 className={styles.cardTitle}>{reward.title}</h3>
                      <p className={styles.cardDesc}>{reward.shortDescription}</p>
                    </div>

                    <div className={styles.cardBottom}>
                      <div className={styles.priceRow}>
                        {reward.redeemableCost !== null ? (
                          <span className={styles.redeemCost}>
                            {formatNumber(reward.redeemableCost)} Redeemable pts
                          </span>
                        ) : null}
                        {reward.illustrativeCashPriceInr !== null ? (
                          <span className={styles.cashOption}>
                            ₹{formatNumber(reward.illustrativeCashPriceInr)} Placeholder
                          </span>
                        ) : null}
                      </div>
                      <Button
                        variant="redeemable"
                        size="sm"
                        fullWidth
                        onClick={() => openRewardDetail(reward)}
                      >
                        View Reward &amp; Redeem
                      </Button>
                    </div>
                  </div>
                </ComicPanelCard>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className={styles.section} aria-label="Reward catalogue">
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Reward Catalogue</h2>
          <span className={styles.sectionHint}>
            Showing {filteredRewards.length}{" "}
            {filteredRewards.length === 1 ? "item" : "items"}
          </span>
        </div>

        <div
          className={styles.filterBar}
          role="tablist"
          aria-label="Filter store rewards by category"
        >
          {storeCategories.map((category) => {
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`${styles.filterBtn} ${
                  isActive ? styles.filterBtnActive : ""
                }`.trim()}
                onClick={() => setActiveCategory(category.id)}
              >
                {category.label}
              </button>
            );
          })}
        </div>

        {filteredRewards.length === 0 ? (
          <ComicPanelCard>
            <div className={styles.emptyWrap}>
              <h3 className={styles.cardTitle}>No Rewards in This Category</h3>
              <p className={styles.cardDesc}>
                No illustrative rewards matched your current filter.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActiveCategory("all")}
              >
                Show All Rewards
              </Button>
            </div>
          </ComicPanelCard>
        ) : (
          <div className={styles.cardsGrid}>
            {filteredRewards.map((reward) => {
              const owned = countOwned(reward.id);
              const isOut = reward.availability === "out-of-stock";
              return (
                <ComicPanelCard key={reward.id}>
                  <div className={styles.rewardCardInner}>
                    <div className={styles.cardTop}>
                      <div className={styles.thumbWrap}>
                        <Image
                          src={reward.imageSrc}
                          alt={reward.title}
                          width={320}
                          height={180}
                          className={styles.thumbImg}
                        />
                      </div>
                      <div className={styles.badgesRow}>
                        <BadgePill tone="default">{reward.categoryLabel}</BadgePill>
                        <BadgePill
                          tone={getStoreAvailabilityTone(reward.availability)}
                        >
                          {reward.availabilityNote}
                        </BadgePill>
                        {owned > 0 ? (
                          <BadgePill tone="redeemable">
                            In Inventory ({owned})
                          </BadgePill>
                        ) : null}
                      </div>
                      <h3 className={styles.cardTitle}>{reward.title}</h3>
                      <p className={styles.cardDesc}>{reward.shortDescription}</p>
                    </div>

                    <div className={styles.cardBottom}>
                      <div className={styles.priceRow}>
                        {reward.redeemableCost !== null ? (
                          <span className={styles.redeemCost}>
                            {formatNumber(reward.redeemableCost)} Redeemable pts
                          </span>
                        ) : null}
                        {reward.illustrativeCashPriceInr !== null ? (
                          <span className={styles.cashOption}>
                            ₹{formatNumber(reward.illustrativeCashPriceInr)}{" "}
                            Placeholder
                          </span>
                        ) : null}
                      </div>
                      <Button
                        variant={isOut ? "secondary" : "primary"}
                        size="sm"
                        fullWidth
                        onClick={() => openRewardDetail(reward)}
                      >
                        {isOut ? "Inspect Availability" : "View Details"}
                      </Button>
                    </div>
                  </div>
                </ComicPanelCard>
              );
            })}
          </div>
        )}
      </section>

      <footer className={styles.disclaimers}>
        <p>{storeCopy.catalogueDisclaimer}</p>
        <p>{storeCopy.ticketDisclaimer}</p>
        <p>{storeCopy.realMoneyDisclaimer}</p>
      </footer>

      <RewardDetailDrawer
        reward={selectedReward}
        snapshot={snapshot}
        reducedMotion={reducedMotion}
        isSubmitting={isSubmitting}
        lastResult={lastResult}
        ownedCount={selectedReward ? countOwned(selectedReward.id) : 0}
        onClose={handleCloseDrawer}
        onRedeemPoints={handleRedeemPoints}
        onSimulateCashOrder={handleSimulateCashOrder}
        onOpenVoucher={handleOpenVoucherFromResult}
      />

      <RewardVoucherDrawer
        item={activeVoucherItem}
        reducedMotion={reducedMotion}
        onClose={() => setActiveVoucherItem(null)}
      />
    </div>
  );
}
