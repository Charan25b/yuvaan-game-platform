import { STORE_REWARD_CATALOGUE } from "@/mock-data/fixtures/store.fixture";
import type {
  EventStatus,
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  StoreRewardItem,
  StudentTicketViewModel,
  TicketEntryStatus,
  YuvaanEventItem,
} from "@/types/platform";

export const EVENTS_COPY = {
  eyebrow: "Festival Schedule",
  title: "Events",
  subtitle:
    "View event times, venues, and pass options. Tickets come from the Game Store.",
  illustrativeDisclaimer:
    "Event dates, venues, and pass rules are mock fixtures ([OPEN DECISION]).",
  storeAcquisitionNote:
    "Event Tickets are redeemed in the Game Store using Store Points (or placeholder cash).",
  ticketsEyebrow: "Event Passes",
  ticketsTitle: "My Tickets",
  ticketsSubtitle: "Owned event passes synced from your Game Store inventory.",
  venueQrDistinctionTitle: "Venue Passes vs. Quest QR",
  venueQrDistinctionBody:
    "Event Tickets are strictly for venue gate entry ([OPEN DECISION]) and never unlock Quest Levels 1–6.",
} as const;

export const EVENT_STATUS_FILTERS: {
  id: "all" | EventStatus;
  label: string;
}[] = [
  { id: "all", label: "All Events" },
  { id: "upcoming", label: "Upcoming" },
  { id: "live", label: "Live" },
  { id: "completed", label: "Completed" },
];

export const ILLUSTRATIVE_EVENTS: YuvaanEventItem[] = [
  {
    id: "evt-finale-showcase",
    title: "Event 1",
    category: "Showcase",
    status: "upcoming",
    dateLabel: "Fest Day 3 (Illustrative)",
    timeLabel: "18:00 – 20:30 IST",
    venue: "Main Auditorium Hall",
    shortDescription:
      "Closing showcase with top team standings and live final stage rounds.",
    overview:
      "Main auditorium closing event featuring live stage exhibition rounds and team recognition (schedule illustrative).",
    imageSrc: "/assets/event-showcase.svg",
    isFeatured: true,
    ticketRequirementLabel: "Ticket 1 Recommended (Store Pass)",
    linkedRewardIds: ["ticket-finale-showcase"],
    schedule: [
      {
        id: "slot-showcase-1",
        timeLabel: "18:00 IST",
        title: "Doors Open & Pass Check",
        note: "Present your Ticket 1 reference at the auditorium gate.",
      },
      {
        id: "slot-showcase-2",
        timeLabel: "18:30 IST",
        title: "Team Standings & Spotlights",
        note: "Overview of current Official Competition Points leaders.",
      },
      {
        id: "slot-showcase-3",
        timeLabel: "19:15 IST",
        title: "Final Live Competition",
        note: "Format and qualification rules remain [OPEN DECISION].",
      },
    ],
    highlights: [
      "Reserved seating block for Ticket 1 holders.",
      "On-stage summary of Official Competition Points team standings.",
    ],
    instructions: [
      "Arrive 20 minutes early with your My Tickets pass.",
      "Redeem passes in Game Store; venue tickets never unlock Quest Levels 1–6.",
    ],
  },
  {
    id: "evt-night-arena",
    title: "Event 2",
    category: "Concert / Pro-Show",
    status: "upcoming",
    dateLabel: "Fest Day 3 (Illustrative)",
    timeLabel: "20:45 – 23:00 IST",
    venue: "Central Quadrangle Stage",
    shortDescription: "Evening pro-show with priority front-zone entry for Ticket 2.",
    overview:
      "Outdoor evening stage concert and showcase following Event 1. Priority gate lane opens for Ticket 2 holders.",
    imageSrc: "/assets/store-ticket.svg",
    isFeatured: false,
    ticketRequirementLabel: "Ticket 2 Available in Store",
    linkedRewardIds: ["ticket-night-arena"],
    schedule: [
      {
        id: "slot-pro-1",
        timeLabel: "20:45 IST",
        title: "Priority Entry Opens",
        note: "Ticket 2 holders use West Gate priority lane.",
      },
      {
        id: "slot-pro-2",
        timeLabel: "21:15 IST",
        title: "Stage Parade & Sets",
        note: "Schedule and lineup remain illustrative ([OPEN DECISION]).",
      },
    ],
    highlights: [
      "Main quadrangle live production.",
      "Priority entry lane for Store Ticket 2 holders.",
    ],
    instructions: [
      "Redeem Ticket 2 in Game Store before stage doors close.",
      "Gate QR verification remains [OPEN DECISION].",
    ],
  },
  {
    id: "evt-arcade-qualifiers",
    title: "Event 3",
    category: "Tournament",
    status: "live",
    dateLabel: "Fest Day 2 (Illustrative)",
    timeLabel: "14:00 – 17:30 IST",
    venue: "Student Activity Atrium",
    shortDescription: "Open atrium booth window for live mini-game runs and Q&A.",
    overview:
      "Mid-fest booth session in the Student Activity Atrium to test mini-games, scan nearby Quest QRs, and ask staff questions.",
    imageSrc: "/assets/game-tower-stack.svg",
    isFeatured: false,
    ticketRequirementLabel: "Open Entry (No Ticket Required)",
    linkedRewardIds: [],
    schedule: [
      {
        id: "slot-arc-1",
        timeLabel: "14:00 IST",
        title: "Booths & Help Desk Open",
        note: "Drop in for Rules help or Arena practice.",
      },
      {
        id: "slot-arc-2",
        timeLabel: "16:00 IST",
        title: "Mid-Day Standings Update",
        note: "Atrium leaderboard check-in.",
      },
    ],
    highlights: [
      "Open entry at any Quest Level.",
      "On-site organizer booth for Quest QR and Store help.",
    ],
    instructions: [
      "No Store ticket needed for atrium walkthroughs.",
      "Scan Campus Quest QRs before playing for Official Points.",
    ],
  },
  {
    id: "evt-design-jam",
    title: "Event 4",
    category: "Workshop",
    status: "completed",
    dateLabel: "Fest Day 1 (Illustrative)",
    timeLabel: "10:30 – 13:00 IST",
    venue: "Seminar Room 2B",
    shortDescription: "Completed Day 1 workshop covering game design and playtesting.",
    overview:
      "Completed opening-day workshop covering arcade difficulty balance, visual craft, and playtesting.",
    imageSrc: "/assets/char-weaver.svg",
    isFeatured: false,
    ticketRequirementLabel: "Completed Session",
    linkedRewardIds: [],
    schedule: [
      {
        id: "slot-jam-1",
        timeLabel: "10:30 IST",
        title: "UI & Game Loop Workshop",
        note: "Concluded opening session.",
      },
      {
        id: "slot-jam-2",
        timeLabel: "12:00 IST",
        title: "Playtest Feedback Round",
        note: "Concluded peer playtest.",
      },
    ],
    highlights: [
      "Arcade difficulty and visual feedback review.",
      "Archived session kept visible for schedule completeness.",
    ],
    instructions: [
      "Session completed (shown for Completed event filter state).",
    ],
  },
];

export function formatEventStatusLabel(
  status: EventStatus
): "Upcoming" | "Live" | "Completed" {
  if (status === "live") return "Live";
  if (status === "completed") return "Completed";
  return "Upcoming";
}

export function getEventById(eventId: string): YuvaanEventItem | null {
  const normalized = eventId.trim().toLowerCase();
  return (
    ILLUSTRATIVE_EVENTS.find(
      (event) => event.id.toLowerCase() === normalized
    ) ?? null
  );
}

export function getLinkedStoreRewardsForEvent(
  event: YuvaanEventItem
): StoreRewardItem[] {
  if (event.linkedRewardIds.length === 0) {
    return [];
  }
  return STORE_REWARD_CATALOGUE.filter((reward) =>
    event.linkedRewardIds.includes(reward.id)
  );
}

export function findEventForInventoryTicket(
  item: OwnerInventoryItem
): YuvaanEventItem | null {
  if (item.rewardId) {
    const byReward = ILLUSTRATIVE_EVENTS.find((event) =>
      event.linkedRewardIds.includes(item.rewardId!)
    );
    if (byReward) return byReward;
  }

  const normalizedTitle = item.title.toLowerCase();
  if (normalizedTitle.includes("ticket 2")) {
    return (
      ILLUSTRATIVE_EVENTS.find((event) => event.id === "evt-night-arena") ??
      null
    );
  }
  if (normalizedTitle.includes("ticket 1") || normalizedTitle.includes("ticket 3")) {
    return (
      ILLUSTRATIVE_EVENTS.find((event) => event.id === "evt-finale-showcase") ??
      null
    );
  }
  return null;
}

export function deriveTicketEntryStatus(
  item: OwnerInventoryItem
): TicketEntryStatus {
  if (item.ticketEntryStatus) {
    return item.ticketEntryStatus;
  }
  const normalizedStatus = item.statusLabel.toLowerCase();
  if (normalizedStatus.includes("checked in")) {
    return "checked-in";
  }
  if (normalizedStatus.includes("pending")) {
    return "entry-pending";
  }
  return "issued";
}

export function formatTicketEntryStatusLabel(
  status: TicketEntryStatus
): "Issued" | "Entry Pending" | "Checked In" {
  if (status === "checked-in") return "Checked In";
  if (status === "entry-pending") return "Entry Pending";
  return "Issued";
}

/**
 * Computes a stable, SSR-safe illustrative ticket reference from an inventory item's ID.
 */
export function deriveDeterministicTicketRef(item: OwnerInventoryItem): string {
  let hash = 2166136261;
  for (let i = 0; i < item.id.length; i += 1) {
    hash ^= item.id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = ((hash >>> 0) % 9000 + 1000).toString(10);
  const tag =
    item.rewardId === "ticket-night-arena"
      ? "NGA"
      : item.rewardId === "ticket-finale-showcase"
        ? "FIN"
        : "EVT";
  return `YVN27-${tag}-${code}`;
}

function buildTicketTypeLabel(item: OwnerInventoryItem): string {
  if (item.acquisitionMethod === "real-money-placeholder") {
    return "Event Ticket (Cash Placeholder Order)";
  }
  return "Event Ticket (Store Redeemable Pass)";
}

/**
 * Derives personal Event Tickets directly from shared session inventory (never duplicates state).
 */
export function deriveStudentTickets(
  inventoryItems: OwnerInventoryItem[],
  snapshot: PlayerSessionSnapshot
): StudentTicketViewModel[] {
  if (!snapshot.isAuthenticated || !snapshot.player) {
    return [];
  }

  return inventoryItems
    .filter((item) => item.category === "Event Ticket")
    .map((item) => {
      const entryStatus = deriveTicketEntryStatus(item);
      return {
        inventoryId: item.id,
        ticketRef: deriveDeterministicTicketRef(item),
        ticketTitle: item.title,
        ticketTypeLabel: buildTicketTypeLabel(item),
        acquiredAtLabel: item.acquiredAtLabel,
        entryStatus,
        entryStatusLabel: formatTicketEntryStatusLabel(entryStatus),
        detailNote: item.detailNote,
        event: findEventForInventoryTicket(item),
      };
    });
}

export function findStudentTicketById(
  ticketId: string,
  inventoryItems: OwnerInventoryItem[],
  snapshot: PlayerSessionSnapshot
): StudentTicketViewModel | null {
  const normalizedTarget = ticketId.trim().toLowerCase();
  const tickets = deriveStudentTickets(inventoryItems, snapshot);
  return (
    tickets.find(
      (ticket) =>
        ticket.inventoryId.toLowerCase() === normalizedTarget ||
        ticket.ticketRef.toLowerCase() === normalizedTarget
    ) ?? null
  );
}
