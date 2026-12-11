import {
  deriveStudentTickets,
  EVENT_STATUS_FILTERS,
  EVENTS_COPY,
  findStudentTicketById,
  formatEventStatusLabel,
  getEventById,
  getLinkedStoreRewardsForEvent,
  ILLUSTRATIVE_EVENTS,
} from "@/mock-data/fixtures/events.fixture";
import type {
  EventStatus,
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  StudentTicketViewModel,
  TicketEntryStatus,
  YuvaanEventItem,
} from "@/types/platform";

/**
 * Events & Venue Tickets Service Boundary.
 * Derives personal tickets from shared session inventory until backed by server ticket APIs.
 */
export function getEventsCopy() {
  return EVENTS_COPY;
}

export function getEventStatusFilters() {
  return EVENT_STATUS_FILTERS;
}

export function listEvents(isEventsEmpty: boolean): YuvaanEventItem[] {
  return isEventsEmpty ? [] : ILLUSTRATIVE_EVENTS;
}

export function getEventDetails(
  eventId: string,
  isEventsEmpty: boolean
): YuvaanEventItem | null {
  return isEventsEmpty ? null : getEventById(eventId);
}

export function getEventStorePassOptions(event: YuvaanEventItem) {
  return getLinkedStoreRewardsForEvent(event);
}

export function listStudentTickets(
  inventoryItems: OwnerInventoryItem[],
  snapshot: PlayerSessionSnapshot
): StudentTicketViewModel[] {
  return deriveStudentTickets(inventoryItems, snapshot);
}

export function getStudentTicket(
  ticketId: string,
  inventoryItems: OwnerInventoryItem[],
  snapshot: PlayerSessionSnapshot
): StudentTicketViewModel | null {
  return findStudentTicketById(ticketId, inventoryItems, snapshot);
}

export function getEventDisplayStatus(status: EventStatus) {
  return formatEventStatusLabel(status);
}

export function getEventStatusTone(
  status: EventStatus
): "info" | "success" | "default" {
  if (status === "live") return "success";
  if (status === "upcoming") return "info";
  return "default";
}

export function getTicketEntryStatusTone(
  status: TicketEntryStatus
): "info" | "warning" | "success" {
  if (status === "checked-in") return "success";
  if (status === "entry-pending") return "warning";
  return "info";
}
