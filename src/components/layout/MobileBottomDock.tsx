"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArenaIcon,
  HomeIcon,
  QrScanIcon,
  RanksIcon,
  StoreIcon,
} from "@/components/ui/Icons";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./MobileBottomDock.module.css";

export function MobileBottomDock() {
  const pathname = usePathname();
  const { openQrModal } = useMockSession();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav className={styles.dock} aria-label="Mobile bottom navigation">
      <Link
        href="/"
        aria-current={isActive("/") ? "page" : undefined}
        className={`${styles.tab} ${isActive("/") ? styles.tabActive : ""}`}
      >
        <HomeIcon className={styles.icon} />
        <span>Home</span>
      </Link>

      <Link
        href="/arena"
        aria-current={isActive("/arena") ? "page" : undefined}
        className={`${styles.tab} ${isActive("/arena") ? styles.tabActive : ""}`}
      >
        <ArenaIcon className={styles.icon} />
        <span>Arena</span>
      </Link>

      <div className={styles.scanSlot}>
        <button
          type="button"
          className={styles.scanBtn}
          onClick={openQrModal}
          aria-label="Open Campus QR Scanner"
        >
          <QrScanIcon style={{ width: 24, height: 24 }} />
        </button>
        <span className={styles.scanLabel}>Scan QR</span>
      </div>

      <Link
        href="/leaderboards"
        aria-current={isActive("/leaderboards") ? "page" : undefined}
        className={`${styles.tab} ${isActive("/leaderboards") ? styles.tabActive : ""}`}
      >
        <RanksIcon className={styles.icon} />
        <span>Ranks</span>
      </Link>

      <Link
        href="/store"
        aria-current={isActive("/store") ? "page" : undefined}
        className={`${styles.tab} ${isActive("/store") ? styles.tabActive : ""}`}
      >
        <StoreIcon className={styles.icon} />
        <span>Store</span>
      </Link>
    </nav>
  );
}
