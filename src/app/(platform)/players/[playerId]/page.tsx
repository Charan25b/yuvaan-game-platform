import { RouteFoundationCard } from "@/components/layout/RouteFoundationCard";

export default async function PublicPlayerProfilePage({
  params,
}: {
  params: Promise<{ playerId: string }>;
}) {
  const { playerId } = await params;

  return (
    <RouteFoundationCard
      phaseLabel="Phase 6 Target"
      title={`Public Player Profile: @${playerId}`}
      description="Inspectable player identity view reached from Leaderboards or Faction rosters. Public field visibility remains an open decision (Redeemable balance stays private by default)."
      primaryAction={{ href: "/leaderboards", label: "Back to Leaderboards" }}
    />
  );
}
