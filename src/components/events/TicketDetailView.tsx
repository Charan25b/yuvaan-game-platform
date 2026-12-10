"use client";

import Link from "next/link";
import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { CalendarIcon, TicketIcon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import {
  EVENTS_COPY,
  findStudentTicketById,
} from "@/mock-data/fixtures/events.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { TicketEntryStatus } from "@/types/platform";
import styles from "./TicketDetailView.module.css";

interface TicketDetailViewProps {
  ticketId: string;
}

function getEntryStatusTone(
  status: TicketEntryStatus
): "info" | "warning" | "success" {
  if (status === "checked-in") return "success";
  if (status === "entry-pending") return "warning";
  return "info";
}

export function TicketDetailView({ ticketId }: TicketDetailViewProps) {
  const { snapshot, inventoryItems, isLoading } = useMockSession();

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="42%" height="36px" />
        <SkeletonBlock width="100%" height="210px" />
        <SkeletonBlock width="100%" height="180px" />
      </div>
    );
  }

  if (!snapshot.isAuthenticated || !snapshot.player) {
    return (
      <div className={styles.stack}>
        <header className={styles.header}>
          <div className={styles.eyebrowRow}>
            <span className={styles.eyebrow}>{EVENTS_COPY.ticketsEyebrow}</span>
            <Link href="/events" className={styles.backLink}>
              Browse Events
            </Link>
          </div>
          <h1 className={styles.title}>Venue Ticket</h1>
        </header>

        <ComicPanelCard>
          <div className={styles.panelInner}>
            <BadgePill tone="warning">Signed Out</BadgePill>
            <h2 className={styles.sectionTitle}>Sign In to View This Ticket</h2>
            <p className={styles.mutedBody}>
              Individual venue tickets are private to the signed-in student
              session.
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

  const ticket = findStudentTicketById(ticketId, inventoryItems, snapshot);

  if (!ticket) {
    return (
      <div className={styles.stack}>
        <header className={styles.header}>
          <div className={styles.eyebrowRow}>
            <span className={styles.eyebrow}>{EVENTS_COPY.ticketsEyebrow}</span>
            <Link href="/tickets" className={styles.backLink}>
              Back to My Tickets
            </Link>
          </div>
          <h1 className={styles.title}>Ticket Not Found</h1>
        </header>

        <ComicPanelCard>
          <div className={styles.panelInner}>
            <BadgePill tone="warning">Unavailable</BadgePill>
            <p className={styles.mutedBody}>
              No owned Event Ticket matching <strong>{ticketId}</strong> was
              found in your current session inventory.
            </p>
            <div className={styles.actionsRow}>
              <ButtonLink href="/tickets" variant="primary" size="sm">
                Open My Tickets
              </ButtonLink>
              <ButtonLink href="/store" variant="redeemable" size="sm">
                Open Game Store
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      </div>
    );
  }

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <div className={styles.eyebrowRow}>
          <span className={styles.eyebrow}>{EVENTS_COPY.ticketsEyebrow}</span>
          <Link href="/tickets" className={styles.backLink}>
            Back to My Tickets
          </Link>
        </div>

        <div className={styles.titleRow}>
          <h1 className={styles.title}>{ticket.ticketTitle}</h1>
          <div className={styles.badgesRow}>
            <BadgePill tone={getEntryStatusTone(ticket.entryStatus)}>
              Status: {ticket.entryStatusLabel}
            </BadgePill>
            <BadgePill tone="default">{ticket.ticketRef}</BadgePill>
          </div>
        </div>
      </header>

      <section className={styles.voucherCard} aria-label="Future venue entry QR placeholder">
        <div className={styles.voucherTop}>
          <span className={styles.voucherKicker}>
            Yuvaan 2027 Venue Entry Pass (Mock)
          </span>
          <span className={styles.voucherRef}>{ticket.ticketRef}</span>
        </div>

        <div className={styles.qrPlaceholderBox}>
          <TicketIcon style={{ width: 34, height: 34, color: "#0f172a" }} />
          <div className={styles.qrStubLabel}>
            Future Venue Entry QR Placeholder
          </div>
          <p className={styles.qrStubSub}>
            Intended strictly for physical venue gate entry upon final festival
            rollout. Real QR code generation, gate verification, and venue
            scanning are not active in this frontend-only phase ([OPEN
            DECISION]).
          </p>
        </div>
      </section>

      <div className={styles.twoCol}>
        <ComicPanelCard>
          <div className={styles.panelInner}>
            <h2 className={styles.sectionTitle}>Event &amp; Venue Information</h2>
            {ticket.event ? (
              <>
                <div className={styles.metaRows}>
                  <div className={styles.metaRow}>
                    <span>Event</span>
                    <strong>{ticket.event.title}</strong>
                  </div>
                  <div className={styles.metaRow}>
                    <span>Date</span>
                    <strong>{ticket.event.dateLabel}</strong>
                  </div>
                  <div className={styles.metaRow}>
                    <span>Time</span>
                    <strong>{ticket.event.timeLabel}</strong>
                  </div>
                  <div className={styles.metaRow}>
                    <span>Venue</span>
                    <strong>{ticket.event.venue}</strong>
                  </div>
                </div>
                <div className={styles.actionsRow}>
                  <ButtonLink
                    href={`/events/${ticket.event.id}`}
                    variant="secondary"
                    size="sm"
                  >
                    <CalendarIcon style={{ width: 15, height: 15 }} />
                    <span>View Event Details</span>
                  </ButtonLink>
                </div>
              </>
            ) : (
              <p className={styles.mutedBody}>
                Linked festival event schedule details remain [OPEN DECISION].
              </p>
            )}
          </div>
        </ComicPanelCard>

        <ComicPanelCard>
          <div className={styles.panelInner}>
            <h2 className={styles.sectionTitle}>Ticket Ownership Details</h2>
            <div className={styles.metaRows}>
              <div className={styles.metaRow}>
                <span>Holder</span>
                <strong>
                  {snapshot.player.displayName} (@{snapshot.player.handle})
                </strong>
              </div>
              <div className={styles.metaRow}>
                <span>Mock Reference</span>
                <strong>{ticket.ticketRef}</strong>
              </div>
              <div className={styles.metaRow}>
                <span>Ticket Type</span>
                <strong>{ticket.ticketTypeLabel}</strong>
              </div>
              <div className={styles.metaRow}>
                <span>Entry Status</span>
                <strong>{ticket.entryStatusLabel}</strong>
              </div>
              <div className={styles.metaRow}>
                <span>Acquired</span>
                <strong>{ticket.acquiredAtLabel}</strong>
              </div>
            </div>
            {ticket.detailNote ? (
              <p className={styles.mutedBody}>{ticket.detailNote}</p>
            ) : null}
          </div>
        </ComicPanelCard>
      </div>

      <ComicPanelCard compact>
        <div className={styles.distinctionBox}>
          <span className={styles.distinctionTitle}>
            {EVENTS_COPY.venueQrDistinctionTitle}
          </span>
          <p className={styles.mutedBody}>{EVENTS_COPY.venueQrDistinctionBody}</p>
        </div>
      </ComicPanelCard>
    </div>
  );
}
