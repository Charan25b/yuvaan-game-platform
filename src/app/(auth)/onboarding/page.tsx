import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";

export default function OnboardingPage() {
  return (
    <ComicPanelCard>
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div>
          <BadgePill tone="info">Phase 2 Foundation Slot</BadgePill>
        </div>
        <h1>Player Onboarding</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
          Reserved for first-time handle/avatar selection, faction setup, and the Open Access +
          Dual Currency introduction wizard.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
          <ButtonLink href="/" variant="primary">
            Finish Preview → Game Home
          </ButtonLink>
          <ButtonLink href="/auth" variant="ghost">
            Back to Auth Gate
          </ButtonLink>
        </div>
      </div>
    </ComicPanelCard>
  );
}
