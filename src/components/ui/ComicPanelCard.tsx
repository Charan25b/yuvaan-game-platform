import type { ReactNode } from "react";
import styles from "./ComicPanelCard.module.css";

interface ComicPanelCardProps {
  variant?: "default" | "elevated" | "accent";
  compact?: boolean;
  className?: string;
  children: ReactNode;
}

export function ComicPanelCard({
  variant = "default",
  compact = false,
  className = "",
  children,
}: ComicPanelCardProps) {
  const classes = [
    styles.card,
    variant !== "default" ? styles[variant] : "",
    compact ? styles.compact : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return <section className={classes}>{children}</section>;
}
