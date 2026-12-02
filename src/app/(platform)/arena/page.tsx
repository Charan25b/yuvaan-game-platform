import { RouteFoundationCard } from "@/components/layout/RouteFoundationCard";
import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ILLUSTRATIVE_GAMES } from "@/mock-data/fixtures/games.fixture";

export default function ArenaPage() {
  return (
    <RouteFoundationCard
      phaseLabel="Phase 3–4 Target"
      title="Game Arena"
      description="Open Access Rule: all mini-games remain playable at every level (Level 0 through Level 6). Levels govern Official Competition Point eligibility and caps only."
    >
      <div style={{ display: "grid", gap: "0.75rem" }}>
        {ILLUSTRATIVE_GAMES.map((game) => (
          <div
            key={game.slug}
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              padding: "0.85rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-surface-elevated)",
            }}
          >
            <div>
              <strong>{game.title}</strong>
              <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                {game.tagline}
              </p>
              <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.4rem" }}>
                <BadgePill tone="success">Open Access</BadgePill>
                <BadgePill>{game.estimatedPlaytime}</BadgePill>
              </div>
            </div>
            <ButtonLink href={`/play/${game.slug}`} size="sm" variant="coral">
              Test Chromeless Play
            </ButtonLink>
          </div>
        ))}
      </div>
    </RouteFoundationCard>
  );
}
