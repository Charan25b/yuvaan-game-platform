import { RouteFoundationCard } from "@/components/layout/RouteFoundationCard";

export default function StorePage() {
  return (
    <RouteFoundationCard
      phaseLabel="Phase 7 Target"
      title="Game Store & My Rewards"
      description="Dedicated Redeemable Game Points store (accessible at every level without QR unlocks), including reward browsing, redemption confirmations, and high-contrast physical stall vouchers."
      primaryAction={{ href: "/arena", label: "Earn Points in Arena" }}
    />
  );
}
