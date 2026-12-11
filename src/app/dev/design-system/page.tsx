import dynamic from "next/dynamic";
import { notFound } from "next/navigation";

const DesignSystemPreviewView =
  process.env.NODE_ENV === "development"
    ? dynamic(() =>
        import("@/components/dev/DesignSystemPreviewView").then(
          (mod) => mod.DesignSystemPreviewView
        )
      )
    : null;

/**
 * Development-only specimen route; hard-404 and tree-shaken in production builds.
 */
export default function DesignSystemPreviewPage() {
  if (!DesignSystemPreviewView) {
    notFound();
  }

  return <DesignSystemPreviewView />;
}
