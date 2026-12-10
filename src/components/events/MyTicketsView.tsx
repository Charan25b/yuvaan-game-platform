"use client";

import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { CalendarIcon, StoreIcon, TicketIcon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import {
  deriveStudentTickets,
  EVENTS_COPY,
} from "@/mock-data/fixtures/events.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { TicketEntryStatus } from "@/types/platform";
import styles from "./MyTicketsView.module.css";

function getEntryStatusTone(
  status: TicketEntryStatus
): "info" | "warning" | "success" {
  if (status === "checked-in") return "success";
  if (status === "entry-pending") return "warning";
  return "info";
}

export function MyTicketsView() {
  const { snapshot, inventoryItems, isLoading } = useMockSession();

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="42%" height="36px" />
        <SkeletonBlock width="100%" height="140px" />
        <SkeletonBlock width="100%" height="220px" />
      </div>
    );
  }

  if (!snapshot.isAuthenticated || !snapshot.player) {
    return (
      <div className={styles.stack}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>{EVENTS_COPY.ticketsEyebrow}</span>
          <h1 className={styles.title}>{EVENTS_COPY.ticketsTitle}</h1>
        </header>

        <ComicPanelCard>
          <div className={styles.stateWrap}>
            <BadgePill tone="warning">Signed Out</BadgePill>
            <h2 className={styles.sectionTitle}>Sign In to View Your Tickets</h2>
            <p className={styles.mutedBody}>
              Event tickets redeemed in the Game Store are private to your
              student session and never displayed on public profiles.
            </p>
            <div className={styles.actionsRow}>
              <ButtonLink href="/auth" variant="primary" size="sm">
                Log In / Register
              </ButtonLink>
              <ButtonLink href="/events" variant="secondary" size="sm">
                Browse Events
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      </div>
    );
  }

  const tickets = deriveStudentTickets(inventoryItems, snapshot);

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{EVENTS_COPY.ticketsEyebrow}</span>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{EVENTS_COPY.ticketsTitle}</h1>
          <div className={styles.headerActions}>
            <ButtonLink href="/events" variant="secondary" size="sm">
              <CalendarIcon style={{ width: 15, height: 15 }} />
              <span>Browse Events</span>
            </ButtonLink>
            <ButtonLink href="/store" variant="redeemable" size="sm">
              <StoreIcon style={{ width: 15, height: 15 }} />
              <span>Game Store</span>
            </ButtonLink>
          </div>
        </div>
        <p className={styles.subtitle}>{EVENTS_COPY.ticketsSubtitle}</p>
      </header>

      {tickets.length === 0 ? (
        <ComicPanelCard>
          <div className={styles.stateWrap}>
            <BadgePill tone="default">0 Event Tickets</BadgePill>
            <h2 className={styles.sectionTitle}>No Event Tickets Acquired Yet</h2>
            <p className={styles.mutedBody}>
              Acquire Event Tickets in the Game Store using Redeemable Game
              Points (or placeholder cash checkout). Any redeemed event pass
              automatically appears here and inside your Profile Inventory.
            </p>
            <div className={styles.actionsRow}>
              <ButtonLink href="/store" variant="redeemable" size="sm">
                Open Game Store
              </ButtonLink>
              <ButtonLink href="/events" variant="primary" size="sm">
                Explore Events
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      ) : (
        <div className={styles.ticketsGrid}>
          {tickets.map((ticket) => (
            <ComicPanelCard key={ticket.inventoryId} variant="elevated">
              <div className={styles.ticketInner}>
                <div className={styles.ticketTop}>
                  <div className={styles.badgesRow}>
                    <BadgePill tone={getEntryStatusTone(ticket.entryStatus)}>
                      {ticket.entryStatusLabel}
                    </BadgePill>
                    <span className={styles.refCode}>{ticket.ticketRef}</span>
                  </div>

                  <h2 className={styles.eventHeading}>
                    {ticket.event ? ticket.event.title : ticket.ticketTitle}
                  </h2>
                  <p className={styles.passName}>{ticket.ticketTitle}</p>

                  <div className={styles.metaRows}>
                    <span>
                      <strong>Type:</strong> {ticket.ticketTypeLabel}
                    </span>
                    <span>
                      <strong>Acquired:</strong> {ticket.acquiredAtLabel}
                    </span>
                    {ticket.event ? (
                      <>
                        <span>
                          <strong>Schedule:</strong> {ticket.event.dateLabel} ·{" "}
                          {ticket.event.timeLabel}
                        </span>
                        <span>
                          <strong>Venue:</strong> {ticket.event.venue}
                        </span>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className={styles.actionsRow}>
                  <ButtonLink
                    href={`/tickets/${encodeURIComponent(ticket.inventoryId)}`}
                    variant="primary"
                    size="sm"
                  >
                    <TicketIcon style={{ width: 15, height: 15 }} />
                    <span>Open Venue Ticket</span>
                  </ButtonLink>
                  {ticket.event ? (
                    <ButtonLink
                      href={`/events/${ticket.event.id}`}
                      variant="secondary"
                      size="sm"
                    >
                      Event Info
                    </ButtonLink>
                  ) : null}
                </div>
              </div>
            </ComicPanelCard>
          ))}
        </div>
      )}

      <ComicPanelCard compact>
        <div className={styles.disclaimerBox}>
          <span className={styles.disclaimerTitle}>
            {EVENTS_COPY.venueQrDistinctionTitle}
          </span>
          <p className={styles.disclaimer}>{EVENTS_COPY.venueQrDistinctionBody}</p>
        </div>
      </ComicPanelCard>
    </div>
  );
}
