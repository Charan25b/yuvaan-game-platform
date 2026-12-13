"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import {
  ArenaIcon,
  CalendarIcon,
  FactionIcon,
  HomeIcon,
  LevelIcon,
  QrScanIcon,
  RanksIcon,
  RulesIcon,
  StoreIcon,
  TicketIcon,
  UserIcon,
} from "@/components/ui/Icons";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./DesktopSideRail.module.css";

const CORE_LINKS = [
  { href: "/", label: "Game Home", Icon: HomeIcon },
  { href: "/arena", label: "Game Arena", Icon: ArenaIcon },
  { href: "/leaderboards", label: "Leaderboards", Icon: RanksIcon },
  { href: "/store", label: "Game Store", Icon: StoreIcon },
  { href: "/events", label: "Events", Icon: CalendarIcon },
];

const SECONDARY_LINKS = [
  { href: "/tickets", label: "My Tickets", Icon: TicketIcon },
  { href: "/levels", label: "Levels & QR Quest", Icon: LevelIcon },
  { href: "/factions", label: "Team Hub", Icon: FactionIcon },
  { href: "/profile", label: "My Profile", Icon: UserIcon },
  { href: "/rules", label: "Rules & Guide", Icon: RulesIcon },
];

export function DesktopSideRail() {
  const pathname = usePathname();
  const { isLoading, snapshot, openQrModal } = useMockSession();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <aside className={styles.rail} aria-label="Primary sidebar navigation">
      <div>
        <Link href="/" className={styles.brand}>
          <Image src="/assets/emblem-yuvaan.svg" alt="Yuvaan Quest emblem" width={38} height={38} />
          <div>
            <div className={styles.brandTitle}>Yuvaan 2027</div>
            <div className={styles.brandSub}>Game Platform</div>
          </div>
        </Link>

        <div className={styles.sectionLabel}>Play &amp; Compete</div>
        <nav className={styles.navList}>
          {CORE_LINKS.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={`${styles.navItem} ${isActive(href) ? styles.navItemActive : ""}`}
            >
              <Icon className={styles.navIcon} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className={styles.sectionLabel}>Quest &amp; Identity</div>
        <nav className={styles.navList}>
          {SECONDARY_LINKS.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={`${styles.navItem} ${isActive(href) ? styles.navItemActive : ""}`}
            >
              <Icon className={styles.navIcon} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </div>

      <div className={styles.footerCard}>
        <Button variant="coral" fullWidth onClick={openQrModal}>
          <QrScanIcon style={{ width: 17, height: 17 }} />
          <span>Scan Campus QR</span>
        </Button>
        <p className={styles.footerLabel}>
          {isLoading
            ? "Restoring session..."
            : snapshot.isAuthenticated && snapshot.player
              ? `${snapshot.player.factionName} • LVL ${snapshot.levelInfo.currentLevel}`
              : "Guest preview — sign in to save progress"}
        </p>
      </div>
    </aside>
  );
}
