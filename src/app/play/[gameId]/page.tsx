import { notFound } from "next/navigation";
import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { getRegisteredGame } from "@/games/registry";

export default async function PlayGamePage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  const game = getRegisteredGame(gameId);

  if (!game) {
    notFound();
  }

  return (
    <main
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "var(--space-4)",
        maxWidth: "820px",
        width: "100%",
        margin: "0 auto",
        gap: "var(--space-4)",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <BadgePill tone="success">Chromeless Viewport</BadgePill>
          <BadgePill tone="info">Open Access</BadgePill>
        </div>
        <ButtonLink href="/arena" size="sm" variant="secondary">
          Exit to Arena
        </ButtonLink>
      </header>

      <ComicPanelCard variant="elevated">
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
            textAlign: "center",
          }}
        >
          <h1>{game.title}</h1>
          <p style={{ color: "var(--text-secondary)" }}>{game.tagline}</p>
          <div
            style={{
              height: "240px",
              borderRadius: "var(--radius-md)",
              border: "2px dashed var(--border-strong)",
              backgroundColor: "var(--bg-canvas)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "1rem",
              gap: "0.5rem",
            }}
          >
            <strong>Independent Mini-Game Stage Slot</strong>
            <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
              Phase 3–4 will mount the self-contained <code>src/games/{game.slug}</code> module
              here via <code>next/dynamic</code> without HUD or bottom dock clutter.
            </span>
          </div>
        </div>
      </ComicPanelCard>

      <footer style={{ textAlign: "center", fontSize: "0.82rem", color: "var(--text-muted)" }}>
        Zero navigation chrome rendered inside <code>/play/{game.slug}</code>.
      </footer>
    </main>
  );
}
