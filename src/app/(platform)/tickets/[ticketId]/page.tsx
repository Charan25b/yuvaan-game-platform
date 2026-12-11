import { TicketDetailView } from "@/components/events/TicketDetailView";
import { decodeRouteParam } from "@/lib/routeParams";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  const { ticketId } = await params;
  return <TicketDetailView ticketId={decodeRouteParam(ticketId)} />;
}
