import { RouteFoundationCard } from "@/components/layout/RouteFoundationCard";

export default function ProfilePage() {
  return (
    <RouteFoundationCard
      phaseLabel="Phase 6 Target"
      title="My Profile"
      description="Reserved for player identity, dual balances, global level, ranks, faction contribution, game-wise personal bests, achievements progression, activity feed, and account settings."
      primaryAction={{ href: "/auth", label: "Preview Auth Route" }}
    />
  );
}
