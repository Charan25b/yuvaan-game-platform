import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";

export default function PlatformLoading() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <ComicPanelCard>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <SkeletonBlock width="42%" height="28px" />
          <SkeletonBlock width="78%" height="18px" />
          <SkeletonBlock width="100%" height="88px" />
        </div>
      </ComicPanelCard>
      <ComicPanelCard>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <SkeletonBlock width="35%" height="22px" />
          <SkeletonBlock width="100%" height="110px" />
        </div>
      </ComicPanelCard>
    </div>
  );
}
