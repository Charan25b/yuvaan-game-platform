import type { ReactNode } from "react";
import styles from "./ComicPanelCard.module.css";

interface ComicPanelCardProps {
  variant?: "default" | "elevated" | "accent";
  compact?: boolean;
  cornerTab?: string;
  className?: string;
  children: ReactNode;
}

export function ComicPanelCard({
  variant = "default",
  compact = false,
  cornerTab,
  className = "",
  children,
}: ComicPanelCardProps) {
  const classes = [
    styles.card,
    variant !== "default" ? styles[variant] : "",
    compact ? styles.compact : "",
    cornerTab ? styles.hasCornerTab : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={classes}>
      {cornerTab ? <span className={styles.cornerTab}>{cornerTab}</span> : null}
      {children}
    </section>
  );
}
