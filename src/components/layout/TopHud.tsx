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
            <QrScanIcon style={{ width: 15, height: 15 }} />
            <span className={styles.scanLabel}>Scan QR</span>
          </Button>

          <Link
            href="/events"
            className={`${styles.iconBtn} ${styles.mobileOnly}`}
            aria-label="Browse Yuvaan Events"
            title="Events"
          >
            <CalendarIcon className={styles.iconSvg} />
          </Link>

          <button
            type="button"
            className={styles.iconBtn}
            onClick={toggleNotifications}
            aria-label="Toggle activity notifications"
            title="Activity & Alerts"
          >
            <BellIcon className={styles.iconSvg} />
            {notifications.length > 0 ? <span className={styles.dot} /> : null}
          </button>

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
        <Link
          href="/levels"
          className={styles.levelLink}
          title="View Global Level Progression"
        >
          <LevelIcon style={{ width: 13, height: 13 }} />
          <span>LVL {snapshot.levelInfo.currentLevel}</span>
        </Link>

        <div className={styles.currencySlot}>
          <DualCurrencyBadges balances={snapshot.balances} mode="compact" />
        </div>
      </div>
    </header>
  );
}
