"use client";

import Image from "next/image";
import Link from "next/link";
import { DualCurrencyBadges } from "@/components/economy/DualCurrencyBadges";
import { LevelSeal } from "@/components/economy/LevelSeal";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./TopHud.module.css";

export function TopHud() {
  const { isLoading, snapshot, notifications, openQrModal, toggleNotifications } =
    useMockSession();
  const { currentLevel, isCapReached } = snapshot.levelInfo;
  const levelSealState = !snapshot.isAuthenticated
    ? "locked"
    : currentLevel === 0 || isCapReached
      ? "qr-ready"
      : "current";

  return (
    <header className={styles.hud}>
      <div className={styles.topBand}>
        <Link href="/" className={styles.mobileBrand} aria-label="Yuvaan Game Home">
          <Image
            src="/assets/emblem-yuvaan.svg"
            alt="Yuvaan Emblem"
            width={24}
            height={24}
            loading="eager"
          />
          <span className={styles.mobileBrandName}>Yuvaan 2027</span>
        </Link>

        <div className={styles.actionsGroup}>
          <Button
            size="sm"
            variant="coral"
            className={styles.desktopOnly}
            onClick={openQrModal}
            aria-label="Open Campus QR Scanner"
          >
            <Icon name="qr" size={16} />
            <span className={styles.scanLabel}>Scan QR</span>
          </Button>

          <Link
            href="/events"
            className={`${styles.iconBtn} ${styles.mobileOnly}`}
            aria-label="Browse Yuvaan Events"
            title="Events"
          >
            <Icon name="calendar" size={20} />
          </Link>

          <button
            type="button"
            className={styles.iconBtn}
            onClick={toggleNotifications}
            aria-label="Toggle activity notifications"
            title="Activity & Alerts"
          >
            <Icon name="bell" size={20} />
            {notifications.length > 0 ? <span className={styles.dot} /> : null}
          </button>

          <Link
            href="/rules"
            className={`${styles.iconBtn} ${styles.desktopOnly}`}
            aria-label="Rules and how to play"
            title="Rules & How to Play"
          >
            <Icon name="rules" size={20} />
          </Link>

          {isLoading ? (
            <SkeletonBlock width="84px" height="32px" />
          ) : snapshot.isAuthenticated && snapshot.player ? (
            <Link
              href="/profile"
              className={styles.avatarLink}
              aria-label={`Profile for ${snapshot.player.displayName}`}
            >
              <Image
                src={snapshot.player.avatarSrc}
                alt={snapshot.player.displayName}
                width={30}
                height={30}
                className={styles.avatarImg}
              />
              <span className={styles.handleText}>@{snapshot.player.handle}</span>
            </Link>
          ) : (
            <ButtonLink
              href="/auth"
              size="sm"
              variant="primary"
              className={styles.loginBtn}
            >
              Log In
            </ButtonLink>
          )}
        </div>
      </div>

      <div className={styles.economyBand}>
        {isLoading ? (
          <>
            <SkeletonBlock width="72px" height="32px" />
            <div className={styles.currencySlot}>
              <SkeletonBlock width="128px" height="32px" />
            </div>
          </>
        ) : (
          <>
            <Link
              href="/levels"
              className={styles.levelLink}
              title="View Global Level Progression"
              aria-label={`Global Level ${currentLevel}`}
            >
              <LevelSeal level={currentLevel} state={levelSealState} size="sm" />
              <span className={styles.levelLabel}>LVL</span>
            </Link>

            <div className={styles.currencySlot}>
              <DualCurrencyBadges balances={snapshot.balances} mode="compact" />
            </div>
          </>
        )}
      </div>
    </header>
  );
}
