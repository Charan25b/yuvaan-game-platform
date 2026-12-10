import { PublicPlayerProfileView } from "@/components/profile/PublicPlayerProfileView";

function decodePlayerParam(rawParam: string): string {
  try {
    return decodeURIComponent(rawParam);
  } catch {
    return rawParam;
  }
}

export default async function PublicPlayerProfilePage({
  params,
}: {
  params: Promise<{ playerId: string }>;
}) {
  const { playerId } = await params;
  const decodedPlayerId = decodePlayerParam(playerId);

  return <PublicPlayerProfileView playerId={decodedPlayerId} />;
}
