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
  eyebrow: "Yuvaan 2027 Festival Lineup",
  title: "Events & Stage Schedule",
  subtitle:
    "Explore Yuvaan 2027 showcases, live campus qualifiers, pro-shows, and design workshops. Venue entry passes are acquired via the Game Store.",
  illustrativeDisclaimer:
    "Event dates, times, venues, and ticket availability notes above are illustrative mock fixtures ([OPEN DECISION]).",
  storeAcquisitionNote:
    "Event Tickets are acquired strictly inside the Game Store using Redeemable Game Points (or placeholder cash option). Official Competition Points never apply.",
  ticketsEyebrow: "Personal Event Passes",
  ticketsTitle: "My Tickets",
  ticketsSubtitle:
    "Event tickets redeemed or logged through the Game Store sync directly from your player inventory.",
  venueQrDistinctionTitle: "Venue Entry QR vs. Campus Quest QR",
  venueQrDistinctionBody:
    "Event Ticket QR placeholders are intended strictly for physical event gate entry ([OPEN DECISION]). Campus Quest Level QRs belong to a completely separate progression system (Levels 1–6) and are never unlocked by event tickets.",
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
    title: "Comic-Con Finale Showcase & Arena Finals",
    category: "Showcase",
    status: "upcoming",
    dateLabel: "Fest Day 3 (Illustrative Date)",
    timeLabel: "18:00 – 20:30 IST",
    venue: "Main Auditorium Hall (Illustrative Campus Venue)",
    shortDescription:
      "Closing night celebration showcasing top team standings, character cosplays, and final stage challenges.",
    overview:
      "The centerpiece Yuvaan 2027 finale brings participating teams and student contenders together inside the main auditorium for live exhibition rounds, character spotlights, and ceremony moments. Details remain illustrative until the fest schedule is finalized.",
    imageSrc: "/assets/event-showcase.svg",
    isFeatured: true,
    ticketRequirementLabel: "Store Event Pass Required (Illustrative)",
    linkedRewardIds: ["ticket-finale-showcase"],
    schedule: [
      {
        id: "slot-showcase-1",
        timeLabel: "18:00 IST",
        title: "Doors Open & Venue Ticket Gate Check",
        note: "Present your Student Event Pass reference at the main auditorium doors.",
      },
      {
        id: "slot-showcase-2",
        timeLabel: "18:30 IST",
        title: "Opening Character & Faction Showcase",
        note: "Stage spotlight introducing student-voted Yuvaan characters and teams.",
      },
      {
        id: "slot-showcase-3",
        timeLabel: "19:15 IST",
        title: "Final Live Competition Showcase",
        note: "Live format and final scoring rules remain [OPEN DECISION].",
      },
    ],
    highlights: [
      "Highlighted Yuvaan 2027 Comic-Con finale atmosphere and live stage commentary.",
      "Dedicated student seating block reserved for Comic-Con Finale Showcase Pass holders.",
      "Team banner showcase honoring season Official Competition Points standings.",
    ],
    instructions: [
      "Arrive 20 minutes early with your My Tickets pass open for future gate verification.",
      "Venue ticket checks remain completely separate from Campus Quest QR level scans.",
      "Acquire passes from the Game Store using Redeemable Game Points.",
    ],
  },
  {
    id: "evt-night-arena",
    title: "Night Arena Pro-Show & Cosplay Parade",
    category: "Concert / Pro-Show",
    status: "upcoming",
    dateLabel: "Fest Day 3 (Illustrative Date)",
    timeLabel: "20:45 – 23:00 IST",
    venue: "Central Quadrangle Stage (Illustrative Campus Venue)",
    shortDescription:
      "Open-air music pro-show, illuminated costume parade, and closing community awards.",
    overview:
      "Following the auditorium showcase, festival action shifts outdoors to the Central Quadrangle Stage for the closing evening pro-show and cosplay parade. Priority front-zone entry uses passes redeemed via the Game Store.",
    imageSrc: "/assets/store-ticket.svg",
    isFeatured: false,
    ticketRequirementLabel: "Priority Entry Pass Available in Store",
    linkedRewardIds: ["ticket-night-arena"],
    schedule: [
      {
        id: "slot-pro-1",
        timeLabel: "20:45 IST",
        title: "Priority Pass Entry Lane Opens",
        note: "Night Arena Pro-Show Priority Entry holders queue at West Gate.",
      },
      {
        id: "slot-pro-2",
        timeLabel: "21:15 IST",
        title: "Cosplay Parade Walk",
        note: "Original fantasy and comic silhouettes showcased on main stage.",
      },
      {
        id: "slot-pro-3",
        timeLabel: "21:50 IST",
        title: "Evening Pro-Show Set",
        note: "Lineup and performance schedule remain illustrative ([OPEN DECISION]).",
      },
    ],
    highlights: [
      "Open-air stage production and illuminated Comic-Con visual backdrop.",
      "Priority viewing zone supported via Store Night Arena Pro-Show passes.",
    ],
    instructions: [
      "Redeem passes in Game Store before stage doors close.",
      "Ticket QR pass generation is deferred to a future phase ([OPEN DECISION]).",
    ],
  },
  {
    id: "evt-arcade-qualifiers",
    title: "Campus Arcade Sprint Live Window",
    category: "Tournament",
    status: "live",
    dateLabel: "Fest Day 2 (Illustrative Date)",
    timeLabel: "14:00 – 17:30 IST",
    venue: "Student Activity Atrium & Digital Arena",
    shortDescription:
      "Mid-fest booth session where players meet at the atrium, discover Campus QRs, and play mini-games.",
    overview:
      "Active mid-festival meetup hub inside the Student Activity Atrium. Students explore campus corridors for Quest QR unlocks, test mini-game setups, and follow live team momentum.",
    imageSrc: "/assets/game-tower-stack.svg",
    isFeatured: false,
    ticketRequirementLabel: "Open Student Entry (Illustrative)",
    linkedRewardIds: [],
    schedule: [
      {
        id: "slot-arc-1",
        timeLabel: "14:00 IST",
        title: "Atrium Booths & Mini-Game Briefing Open",
        note: "Walk up to any booth to view rules or try mini-games in Arena.",
      },
      {
        id: "slot-arc-2",
        timeLabel: "16:00 IST",
        title: "Mid-Day Team Standing Update",
        note: "Unofficial stage callout celebrating active team contributors.",
      },
    ],
    highlights: [
      "Open access to all students regardless of unlocked Quest Level.",
      "Live organizer Q&A booth for Rules & Game Store questions.",
    ],
    instructions: [
      "No Store Event Ticket required for general atrium walkthroughs (illustrative).",
      "Official Competition Points still require unlocking Campus Quest QRs prior to play.",
    ],
  },
  {
    id: "evt-design-jam",
    title: "Character Lore & Indie Game Design Jam",
    category: "Workshop",
    status: "completed",
    dateLabel: "Fest Day 1 (Illustrative Date)",
    timeLabel: "10:30 – 13:00 IST",
    venue: "Seminar Room 2B (Illustrative Campus Venue)",
    shortDescription:
      "Opening-day creative session exploring comic-panel UI craft, character silhouettes, and game loops.",
    overview:
      "Completed opening-day workshop covering character design sketches, arcade difficulty balancing, and festival quest storytelling with student creators.",
    imageSrc: "/assets/char-weaver.svg",
    isFeatured: false,
    ticketRequirementLabel: "Completed Session (Archive)",
    linkedRewardIds: [],
    schedule: [
      {
        id: "slot-jam-1",
        timeLabel: "10:30 IST",
        title: "Character Archetypes & Comic Framing",
        note: "Concluded session exploring bold outline visual design.",
      },
      {
        id: "slot-jam-2",
        timeLabel: "12:00 IST",
        title: "Playtest & Critique Circle",
        note: "Concluded peer review of early arcade mechanics.",
      },
    ],
    highlights: [
      "Hands-on walkthrough of fantasy character emblems and restrained Comic-Con panels.",
      "Archived showcase materials remain open for browsing.",
    ],
    instructions: [
      "This session has concluded and is displayed for Completed event status coverage.",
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
  if (normalizedTitle.includes("night arena")) {
    return (
      ILLUSTRATIVE_EVENTS.find((event) => event.id === "evt-night-arena") ??
      null
    );
  }
  if (normalizedTitle.includes("showcase") || normalizedTitle.includes("finale")) {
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
