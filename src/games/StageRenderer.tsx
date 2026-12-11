"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { GameAdapterSpec, GameStageProps } from "@/types/platform";

const DynamicMockSandboxAdapter = dynamic(
  () =>
    import("@/games/mock-sandbox/MockSandboxAdapter").then(
      (mod) => mod.MockSandboxAdapter
    ),
  { ssr: false }
);

interface StageRendererProps extends GameStageProps {
  adapterSpec: GameAdapterSpec;
}

/**
 * Client stage loader decoupled from individual mini-game implementations.
 * Currently loads the isolated temporary mock test adapter via next/dynamic ({ ssr: false }),
 * while keeping the extension branch open for future dynamic modules or iframe bundles.
 */
export function StageRenderer({
  adapterSpec,
  ...stageProps
}: StageRendererProps) {
  const onErrorRef = useRef(stageProps.onError);

  useEffect(() => {
    onErrorRef.current = stageProps.onError;
  }, [stageProps.onError]);

  useEffect(() => {
    if (adapterSpec.capabilities.kind === "iframe") {
      onErrorRef.current(
        "Iframe-based game bridge is deferred until external game packages are inspected."
      );
    }
  }, [adapterSpec.capabilities.kind]);

  if (adapterSpec.capabilities.kind === "iframe") {
    return null;
  }

  // Note: Future slugs will switch on `adapterSpec.slug` to return each game's own client adapter.
  return <DynamicMockSandboxAdapter {...stageProps} />;
}
