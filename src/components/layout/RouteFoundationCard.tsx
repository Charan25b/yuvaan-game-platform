import type { ReactNode } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import styles from "./RouteFoundationCard.module.css";

interface RouteFoundationCardProps {
  phaseLabel: string;
  title: string;
  description: string;
  primaryAction?: { href: string; label: string };
  children?: ReactNode;
}

export function RouteFoundationCard({
  phaseLabel,
  title,
  description,
  primaryAction,
  children,
}: RouteFoundationCardProps) {
  return (
    <ComicPanelCard>
      <div className={styles.header}>
        <h1>{title}</h1>
        <BadgePill tone="info">{phaseLabel}</BadgePill>
      </div>
      <p className={styles.subtitle}>{description}</p>
      {children ? <div style={{ marginTop: "1rem" }}>{children}</div> : null}
      <div className={styles.actions}>
        {primaryAction ? (
          <ButtonLink href={primaryAction.href} variant="primary">
            {primaryAction.label}
          </ButtonLink>
        ) : null}
        <ButtonLink href="/" variant="secondary">
          Back to Game Home
        </ButtonLink>
      </div>
    </ComicPanelCard>
  );
}
