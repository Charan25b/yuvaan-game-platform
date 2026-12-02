import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";

export default function AuthPage() {
  return (
    <ComicPanelCard>
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div>
          <BadgePill tone="info">Phase 2 Foundation Slot</BadgePill>
        </div>
        <h1>Student Entry &amp; Auth Gate</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
          This isolated <code>(auth)</code> route group hosts future adaptable college-email
          registration, login, and recovery UI without loading the game HUD or bottom dock.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
          <ButtonLink href="/onboarding" variant="primary">
            Preview Onboarding Route
          </ButtonLink>
          <ButtonLink href="/" variant="secondary">
            Enter Platform Shell
          </ButtonLink>
        </div>
      </div>
    </ComicPanelCard>
  );
}
