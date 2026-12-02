import { Suspense } from "react";
import { AuthGateView } from "@/components/auth/AuthGateView";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";

function AuthGateSkeleton() {
  return (
    <ComicPanelCard>
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <SkeletonBlock width="100%" height="44px" />
        <SkeletonBlock width="60%" height="28px" />
        <SkeletonBlock width="100%" height="46px" />
        <SkeletonBlock width="100%" height="46px" />
        <SkeletonBlock width="100%" height="50px" />
      </div>
    </ComicPanelCard>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<AuthGateSkeleton />}>
      <AuthGateView />
    </Suspense>
  );
}
