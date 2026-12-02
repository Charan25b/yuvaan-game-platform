import { RouteFoundationCard } from "@/components/layout/RouteFoundationCard";

export default function LeaderboardsPage() {
  return (
    <RouteFoundationCard
      phaseLabel="Phase 6 Target"
      title="Individual & Faction Leaderboards"
      description="Reserved for segmented Individual vs. Factions rankings, top-3 podium, sticky player-rank row, and tap-through links to Public Player Profiles."
      primaryAction={{ href: "/players/cipher_knight", label: "Preview Public Profile Route" }}
    />
  );
}
