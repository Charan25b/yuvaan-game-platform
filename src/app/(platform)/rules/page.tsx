import { RouteFoundationCard } from "@/components/layout/RouteFoundationCard";

export default function RulesPage() {
  return (
    <RouteFoundationCard
      phaseLabel="Phase 2 Target"
      title="Rules & How to Play"
      description="Plain-language guide covering the Open Access Rule, strict separation between Official Competition Points and Redeemable Game Points, Campus QR Levels 0–6, Factions, and Final Live Competition."
      primaryAction={{ href: "/arena", label: "Go to Arena" }}
    />
  );
}
