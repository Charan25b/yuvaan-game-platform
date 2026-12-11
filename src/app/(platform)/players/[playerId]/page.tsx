import { PublicPlayerProfileView } from "@/components/profile/PublicPlayerProfileView";
import { decodeRouteParam } from "@/lib/routeParams";

export default async function PublicPlayerProfilePage({
  params,
}: {
  params: Promise<{ playerId: string }>;
}) {
  const { playerId } = await params;

  return <PublicPlayerProfileView playerId={decodeRouteParam(playerId)} />;
}
