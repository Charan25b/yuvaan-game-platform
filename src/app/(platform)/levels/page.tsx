import { RouteFoundationCard } from "@/components/layout/RouteFoundationCard";
import { BadgePill } from "@/components/ui/BadgePill";
import { ILLUSTRATIVE_LEVEL_TIERS } from "@/mock-data/fixtures/levels.fixture";

export default function LevelsPage() {
  return (
    <RouteFoundationCard
      phaseLabel="Phase 5 Target"
      title="Levels & Campus QR Quest"
      description="Global Levels 0–6 apply across all mini-games. Below are temporary illustrative cap tiers (final cap numbers remain an open decision)."
      primaryAction={{ href: "/arena", label: "Visit Game Arena" }}
    >
      <div style={{ display: "grid", gap: "0.55rem" }}>
        {ILLUSTRATIVE_LEVEL_TIERS.map((tier) => (
          <div
            key={tier.level}
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.5rem",
              padding: "0.65rem 0.85rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-surface-elevated)",
            }}
          >
            <span>
              <strong>LVL {tier.level}</strong> — {tier.title}
            </span>
            <BadgePill tone={tier.illustrativeCap === null ? "success" : "official"}>
              {tier.illustrativeCap === null
                ? "Uncapped Official Points"
                : tier.illustrativeCap === 0
                  ? "0 Official (Scan LVL 1 QR)"
                  : `Illustrative Cap: ${tier.illustrativeCap.toLocaleString()}`}
            </BadgePill>
          </div>
        ))}
      </div>
    </RouteFoundationCard>
  );
}
