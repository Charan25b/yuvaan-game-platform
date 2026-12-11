import type { ReactNode } from "react";
import styles from "./BadgePill.module.css";

export type BadgeTone =
  | "default"
  | "official"
  | "redeemable"
  | "decorative"
  | "warning"
  | "success"
  | "info"
  | "accent"
  | "danger"
  | "qr-ready";

interface BadgePillProps {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

export function BadgePill({ tone = "default", className = "", children }: BadgePillProps) {
  const toneClass =
    tone === "qr-ready"
      ? styles.qrReady
      : tone === "accent"
        ? styles.info
        : tone !== "default"
          ? styles[tone]
          : "";

  const classes = [styles.pill, toneClass, className].filter(Boolean).join(" ");

  return <span className={classes}>{children}</span>;
}
