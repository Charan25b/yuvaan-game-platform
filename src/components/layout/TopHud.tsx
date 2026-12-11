"use client";

import Image from "next/image";
import Link from "next/link";
import { DualCurrencyBadges } from "@/components/economy/DualCurrencyBadges";
import { Button, ButtonLink } from "@/components/ui/Button";
import {
  BellIcon,
  CalendarIcon,
  LevelIcon,
  QrScanIcon,
  RulesIcon,
} from "@/components/ui/Icons";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./TopHud.module.css";

export function TopHud() {
  const { snapshot, notifications, openQrModal, toggleNotifications } = useMockSession();

  return (
    <header className={styles.hud}>
      <div className={styles.left}>
        <Link href="/" className={styles.mobileBrand} aria-label="Yuvaan Game Home">
          <Image
            src="/assets/emblem-yuvaan.svg"
            alt="Yuvaan Emblem"
            width={22}
            height={22}
            loading="eager"
          />
        </Link>

        <Link
          href="/levels"
          className={styles.levelLink}
          title="View Global Level Progression"
        >
          <LevelIcon style={{ width: 13, height: 13 }} />
          <span>LVL {snapshot.levelInfo.currentLevel}</span>
        </Link>
      </div>

      <div className={styles.right}>
        <DualCurrencyBadges balances={snapshot.balances} mode="compact" />

        <Button
          size="sm"
          variant="coral"
          className={styles.desktopOnly}
          onClick={openQrModal}
          aria-label="Open Campus QR Scanner"
        >
          <QrScanIcon style={{ width: 15, height: 15 }} />
          <span className={styles.scanLabel}>Scan QR</span>
        </Button>

        <button
          type="button"
          className={`${styles.iconBtn} ${styles.compactIconBtn}`}
          onClick={toggleNotifications}
          aria-label="Toggle activity notifications"
          title="Activity & Alerts"
        >
          <BellIcon className={styles.iconSvg} />
          {notifications.length > 0 ? <span className={styles.dot} /> : null}
        </button>

        <Link
          href="/events"
          className={`${styles.iconBtn} ${styles.mobileOnly}`}
          aria-label="Browse Yuvaan Events"
          title="Events"
        >
          <CalendarIcon className={styles.iconSvg} />
        </Link>

        <Link
          href="/rules"
          className={`${styles.iconBtn} ${styles.desktopOnly}`}
          aria-label="Rules and how to play"
          title="Rules & How to Play"
        >
          <RulesIcon className={styles.iconSvg} />
        </Link>

        {snapshot.isAuthenticated && snapshot.player ? (
          <Link
            href="/profile"
            className={styles.avatarLink}
            aria-label={`Profile for ${snapshot.player.displayName}`}
          >
            <Image
              src={snapshot.player.avatarSrc}
              alt={snapshot.player.displayName}
              width={28}
              height={28}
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
    </header>
  );
}
