import type { ReactNode } from "react";
import styles from "./layout.module.css";

/**
 * Chromeless gameplay layout outside the (platform) route group.
 * Intentionally excludes TopHud, DesktopSideRail, and MobileBottomDock.
 */
export default function PlayLayout({ children }: { children: ReactNode }) {
  return <div className={styles.viewport}>{children}</div>;
}
