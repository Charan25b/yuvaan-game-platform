import { notFound } from "next/navigation";
import { GameplayShell } from "@/components/play/GameplayShell";
import { getGameAdapterSpec, getRegisteredGame } from "@/games/registry";

export default async function PlayGamePage({
  params,
  searchParams,
}: {
  params: Promise<{ gameId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { gameId } = await params;
  const resolvedSearchParams = await searchParams;
  const rawMode = resolvedSearchParams.mode;
  const urlMode = typeof rawMode === "string" ? rawMode : Array.isArray(rawMode) ? rawMode[0] : undefined;

  const game = getRegisteredGame(gameId);

  if (!game) {
    notFound();
  }

  const adapterSpec = getGameAdapterSpec(game.slug);

  return <GameplayShell game={game} adapterSpec={adapterSpec} urlMode={urlMode} />;
}
