import { notFound } from "next/navigation";
import { GameplayShell } from "@/components/play/GameplayShell";
import {
  getPlayableGameAdapter,
  getPlayableGameMeta,
} from "@/services/gamesService";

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
  const urlMode =
    typeof rawMode === "string"
      ? rawMode
      : Array.isArray(rawMode)
        ? rawMode[0]
        : undefined;

  const game = getPlayableGameMeta(gameId);

  if (!game) {
    notFound();
  }

  const adapterSpec = getPlayableGameAdapter(game.slug);

  return (
    <GameplayShell
      game={game}
      adapterSpec={adapterSpec}
      urlMode={urlMode}
    />
  );
}
