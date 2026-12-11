import { EventDetailView } from "@/components/events/EventDetailView";
import { decodeRouteParam } from "@/lib/routeParams";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  return <EventDetailView eventId={decodeRouteParam(eventId)} />;
}
