import Image from "next/image";
import { RouteFoundationCard } from "@/components/layout/RouteFoundationCard";
import { BadgePill } from "@/components/ui/BadgePill";
import { ILLUSTRATIVE_FACTIONS } from "@/mock-data/fixtures/factions.fixture";

export default function FactionsPage() {
  return (
    <RouteFoundationCard
      phaseLabel="Phase 6 Target"
      title="Faction Hub"
      description="Dedicated hub for faction lore, standings, and member contributions. Faction names, assignment, and scoring rules remain open decisions."
      primaryAction={{ href: "/leaderboards", label: "View Leaderboards" }}
    >
      <div style={{ display: "grid", gap: "0.75rem" }}>
        {ILLUSTRATIVE_FACTIONS.map((faction) => (
          <div
            key={faction.id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              padding: "0.75rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-surface-elevated)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <Image
                src={faction.crestSrc}
                alt={`${faction.name} crest`}
                width={40}
                height={40}
              />
              <div>
                <strong>{faction.name}</strong>
                <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  {faction.motto}
                </p>
              </div>
            </div>
            <BadgePill tone="official">
              #{faction.rank} • {faction.totalOfficialPoints.toLocaleString()}
            </BadgePill>
          </div>
        ))}
      </div>
    </RouteFoundationCard>
  );
}
