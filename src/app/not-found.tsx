import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import styles from "./status.module.css";

export default function NotFoundPage() {
  return (
    <div className={styles.center}>
      <ComicPanelCard className={styles.cardBox}>
        <BadgePill tone="info">404 — Route Not Found</BadgePill>
        <h1>Off the Campus Map</h1>
        <p className={styles.muted}>
          This quest path, player profile, or mini-game module could not be found.
        </p>
        <div className={styles.actions}>
          <ButtonLink href="/" variant="primary">
            Back to Game Home
          </ButtonLink>
          <ButtonLink href="/arena" variant="secondary">
            Browse Arena
          </ButtonLink>
        </div>
      </ComicPanelCard>
    </div>
  );
}
