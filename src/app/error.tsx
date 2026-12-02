"use client";

import { useEffect } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import styles from "./status.module.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Yuvaan Game Platform boundary error:", error);
  }, [error]);

  return (
    <div className={styles.center}>
      <ComicPanelCard className={styles.cardBox}>
        <BadgePill tone="warning">Unexpected Error</BadgePill>
        <h1>Something disrupted the quest</h1>
        <p className={styles.muted}>
          A temporary view error occurred. Retry this screen or return to Game Home.
        </p>
        <div className={styles.actions}>
          <Button variant="primary" onClick={reset}>
            Try Again
          </Button>
          <ButtonLink href="/" variant="secondary">
            Return Home
          </ButtonLink>
        </div>
      </ComicPanelCard>
    </div>
  );
}
