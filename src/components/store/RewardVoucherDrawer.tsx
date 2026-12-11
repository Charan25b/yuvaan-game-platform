"use client";

import gsap from "gsap";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/Icons";
import { REWARD_VOUCHER_COPY } from "@/constants/qrAndVouchers";
import { useModalAccessibility } from "@/lib/useModalAccessibility";
import { useReducedMotionPreference } from "@/lib/usePrefersReducedMotion";
import {
  formatInventoryAcquisitionLabel,
  getInventoryRewardMeta,
} from "@/services/storeService";
import type { OwnerInventoryItem } from "@/types/platform";
import styles from "./RewardVoucherDrawer.module.css";

interface RewardVoucherDrawerProps {
  item: OwnerInventoryItem | null;
  reducedMotion: boolean;
  onClose: () => void;
}

export function RewardVoucherDrawer({
  item,
  reducedMotion: sessionReducedMotion,
  onClose,
}: RewardVoucherDrawerProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotionPreference(sessionReducedMotion);

  useModalAccessibility({
    isOpen: Boolean(item),
    containerRef: sheetRef,
    onClose,
  });

  useEffect(() => {
    if (!item || reducedMotion || !sheetRef.current) {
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
  }, [item, reducedMotion]);

  if (!item) {
    return null;
  }

  // Defensive lookup: never fabricate missing fields or mutate item.
  const catalogueMeta = getInventoryRewardMeta(item.rewardId);

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reward-voucher-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className={styles.sheet} ref={sheetRef}>
        <div className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>{REWARD_VOUCHER_COPY.eyebrow}</span>
            <div className={styles.badgesRow}>
              <BadgePill tone="info">{item.category}</BadgePill>
              <BadgePill tone="redeemable">{item.statusLabel}</BadgePill>
            </div>
            <h2 id="reward-voucher-title" className={styles.title}>
              {item.title}
            </h2>
            {catalogueMeta?.shortDescription ? (
              <p className={styles.desc}>{catalogueMeta.shortDescription}</p>
            ) : null}
          </div>

          <button
            type="button"
            className={styles.closeBtn}
            aria-label={REWARD_VOUCHER_COPY.closeAriaLabel}
            onClick={onClose}
          >
            <CloseIcon style={{ width: 18, height: 18 }} />
          </button>
        </div>

        {catalogueMeta?.imageSrc ? (
          <div className={styles.artFrame}>
            <Image
              src={catalogueMeta.imageSrc}
              alt={item.title}
              width={320}
              height={180}
              className={styles.artImg}
            />
          </div>
        ) : null}

        <div className={styles.sectionBox}>
          <span className={styles.sectionHeading}>Recorded Entry Summary</span>
          <div className={styles.metaRows}>
            <div className={styles.metaRow}>
              <span>Category</span>
              <strong>{item.category}</strong>
            </div>
            <div className={styles.metaRow}>
              <span>Status</span>
              <strong>{item.statusLabel}</strong>
            </div>
            <div className={styles.metaRow}>
              <span>Acquired</span>
              <strong>{item.acquiredAtLabel}</strong>
            </div>
            <div className={styles.metaRow}>
              <span>Acquisition Method</span>
              <strong>
                {formatInventoryAcquisitionLabel(item.acquisitionMethod)}
              </strong>
            </div>
          </div>
          {item.detailNote ? (
            <p className={styles.detailNoteBox}>{item.detailNote}</p>
          ) : null}
        </div>

        <div className={styles.sectionBox}>
          <span className={styles.sectionHeading}>Catalogue Notes</span>
          {catalogueMeta && catalogueMeta.details.length > 0 ? (
            <ul className={styles.detailsList}>
              {catalogueMeta.details.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : (
            <p className={styles.desc}>
              {REWARD_VOUCHER_COPY.missingCatalogueNotice}
            </p>
          )}
        </div>

        <div className={styles.noticeBox} role="note">
          {REWARD_VOUCHER_COPY.placeholderNotice}
        </div>

        <p className={styles.disclaimer}>
          {REWARD_VOUCHER_COPY.officialExclusionNote}
        </p>

        <div className={styles.footerRow}>
          <Button variant="secondary" size="md" onClick={onClose}>
            {REWARD_VOUCHER_COPY.closeButtonLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
