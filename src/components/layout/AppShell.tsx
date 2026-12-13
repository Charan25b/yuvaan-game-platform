"use client";

import type { ReactNode } from "react";
import { DesktopSideRail } from "@/components/layout/DesktopSideRail";
import { MobileBottomDock } from "@/components/layout/MobileBottomDock";
import { NotificationsDrawer } from "@/components/layout/NotificationsDrawer";
import { QrScannerModal } from "@/components/layout/QrScannerModal";
import { TopHud } from "@/components/layout/TopHud";
import { Button, ButtonLink } from "@/components/ui/Button";
import { AlertIcon } from "@/components/ui/Icons";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./AppShell.module.css";

export function AppShell({ children }: { children: ReactNode }) {
  const { isLoading, networkError, retryLoad, snapshot } = useMockSession();

  return (
    <div className={styles.shell}>
      <DesktopSideRail />
      <TopHud />

      <main className={styles.main}>
        {networkError ? (
          <div className={`${styles.banner} ${styles.errorBanner}`} role="alert">
            <div className={styles.bannerContent}>
              <AlertIcon style={{ width: 18, height: 18, color: "var(--status-danger)" }} />
              <span>{networkError}</span>
            </div>
            <Button size="sm" variant="secondary" onClick={retryLoad}>
              Retry Connection
            </Button>
          </div>
        ) : null}

        {!isLoading && !snapshot.isAuthenticated ? (
          <div className={`${styles.banner} ${styles.guestBanner}`}>
            <div className={styles.bannerContent}>
              <span>
                Browsing in <strong>Guest Preview</strong> — sign in to save balances,
                game stats, and tickets.
              </span>
            </div>
            <ButtonLink href="/auth" size="sm" variant="primary">
              Sign In
            </ButtonLink>
          </div>
        ) : null}

        {children}
      </main>

      <MobileBottomDock />
      <QrScannerModal />
      <NotificationsDrawer />
    </div>
  );
}
