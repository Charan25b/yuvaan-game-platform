"use client";

import Image from "next/image";
import Link from "next/link";
import { BadgePill } from "@/components/ui/BadgePill";
import { ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { StoreIcon, TicketIcon } from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { formatNumber } from "@/lib/format";
import {
  deriveStudentTickets,
  EVENTS_COPY,
  formatEventStatusLabel,
  getEventById,
  getLinkedStoreRewardsForEvent,
} from "@/mock-data/fixtures/events.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./EventDetailView.module.css";

interface EventDetailViewProps {
  eventId: string;
}

export function EventDetailView({ eventId }: EventDetailViewProps) {
  const { snapshot, inventoryItems, isLoading, isEventsEmpty } =
    useMockSession();

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="45%" height="36px" />
        <SkeletonBlock width="100%" height="200px" />
        <SkeletonBlock width="100%" height="180px" />
      </div>
    );
  }

  const event = isEventsEmpty ? null : getEventById(eventId);

  if (!event) {
    return (
      <div className={styles.stack}>
        <header className={styles.header}>
          <div className={styles.eyebrowRow}>
            <span className={styles.eyebrow}>{EVENTS_COPY.eyebrow}</span>
            <Link href="/events" className={styles.backLink}>
              Back to Events
            </Link>
          </div>
          <h1 className={styles.title}>Event Not Found</h1>
        </header>

        <ComicPanelCard>
          <div className={styles.panelInner}>
            <BadgePill tone="warning">Unlisted Event</BadgePill>
            <p className={styles.overviewText}>
              No illustrative Yuvaan event matches <strong>{eventId}</strong>.
            </p>
            <div className={styles.actionsRow}>
              <ButtonLink href="/events" variant="primary" size="sm">
                Browse Events
              </ButtonLink>
              <ButtonLink href="/tickets" variant="secondary" size="sm">
                Open My Tickets
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      </div>
    );
  }

  const studentTickets = deriveStudentTickets(inventoryItems, snapshot);
  const ownedEventTickets = studentTickets.filter(
    (ticket) => ticket.event?.id === event.id
  );
  const linkedRewards = getLinkedStoreRewardsForEvent(event);

  const statusTone =
    event.status === "live"
      ? "success"
      : event.status === "upcoming"
        ? "info"
        : "default";

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <div className={styles.eyebrowRow}>
          <span className={styles.eyebrow}>{EVENTS_COPY.eyebrow}</span>
          <Link href="/events" className={styles.backLink}>
            Back to Events
          </Link>
        </div>

        <div className={styles.badgesRow}>
          <BadgePill tone="default">{event.category}</BadgePill>
          <BadgePill tone={statusTone}>
            {formatEventStatusLabel(event.status)}
          </BadgePill>
          {event.isFeatured ? <BadgePill tone="official">Featured</BadgePill> : null}
        </div>

        <h1 className={styles.title}>{event.title}</h1>
      </header>

      <ComicPanelCard variant="accent">
        <div className={styles.heroGrid}>
          <div className={styles.artWrap}>
            <Image
              src={event.imageSrc}
              alt={event.title}
              width={320}
              height={180}
              className={styles.artImg}
            />
          </div>

          <div className={styles.heroInfo}>
            <p className={styles.overviewText}>{event.overview}</p>
            <div className={styles.metaRows}>
              <span>
                <strong>Date:</strong> {event.dateLabel}
              </span>
              <span>
                <strong>Time:</strong> {event.timeLabel}
              </span>
              <span>
                <strong>Venue:</strong> {event.venue}
              </span>
              <span>
                <strong>Entry Policy:</strong> {event.ticketRequirementLabel}
              </span>
            </div>
          </div>
        </div>
      </ComicPanelCard>

      {ownedEventTickets.length > 0 ? (
        <ComicPanelCard variant="elevated">
          <div className={styles.ownedBox}>
            <div className={styles.ownedCopy}>
              <BadgePill tone="redeemable">Owned Pass Detected</BadgePill>
              <h2 className={styles.ownedTitle}>
                You hold {ownedEventTickets.length}{" "}
                {ownedEventTickets.length === 1 ? "ticket" : "tickets"} for this
                event
              </h2>
              <span className={styles.ownedMeta}>
                Ref: {ownedEventTickets[0].ticketRef} · Status:{" "}
                {ownedEventTickets[0].entryStatusLabel}
              </span>
            </div>
            <div className={styles.actionsRow}>
              <ButtonLink
                href={`/tickets/${encodeURIComponent(ownedEventTickets[0].inventoryId)}`}
                variant="redeemable"
                size="sm"
              >
                <TicketIcon style={{ width: 15, height: 15 }} />
                <span>Open My Ticket</span>
              </ButtonLink>
              {ownedEventTickets.length > 1 ? (
                <ButtonLink href="/tickets" variant="secondary" size="sm">
                  View All My Tickets
                </ButtonLink>
              ) : null}
            </div>
          </div>
        </ComicPanelCard>
      ) : null}

      <ComicPanelCard>
        <div className={styles.panelInner}>
          <h2 className={styles.sectionTitle}>Schedule &amp; Timeline</h2>
          <div className={styles.scheduleList}>
            {event.schedule.map((slot) => (
              <div key={slot.id} className={styles.scheduleRow}>
                <span className={styles.slotTime}>{slot.timeLabel}</span>
                <div className={styles.slotBody}>
                  <span className={styles.slotTitle}>{slot.title}</span>
                  <span className={styles.slotNote}>{slot.note}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ComicPanelCard>

      <div className={styles.twoCol}>
        <ComicPanelCard>
          <div className={styles.panelInner}>
            <h2 className={styles.sectionTitle}>Event Highlights</h2>
            <ul className={styles.bulletList}>
              {event.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </ComicPanelCard>

        <ComicPanelCard>
          <div className={styles.panelInner}>
            <h2 className={styles.sectionTitle}>Important Instructions</h2>
            <ul className={styles.bulletList}>
              {event.instructions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </ComicPanelCard>
      </div>

      <ComicPanelCard>
        <div className={styles.panelInner}>
          <h2 className={styles.sectionTitle}>
            Ticket Types &amp; Store Availability
          </h2>

          {linkedRewards.length === 0 ? (
            <div className={styles.mutedBox}>
              {event.ticketRequirementLabel}. No Store pass acquisition is
              configured for this event in the current mock fixtures.
            </div>
          ) : (
            <div className={styles.ticketOptionList}>
              {linkedRewards.map((reward) => (
                <div key={reward.id} className={styles.ticketOptionRow}>
                  <div className={styles.ticketOptionCopy}>
                    <span className={styles.ticketOptionTitle}>
                      {reward.title}
                    </span>
                    <span className={styles.ticketOptionMeta}>
                      {reward.redeemableCost !== null
                        ? `${formatNumber(reward.redeemableCost)} Redeemable Game Points`
                        : "Store Pass"}
                      {reward.illustrativeCashPriceInr !== null
                        ? ` · ₹${formatNumber(reward.illustrativeCashPriceInr)} Cash Placeholder`
                        : ""}{" "}
                      · {reward.availabilityNote}
                    </span>
                  </div>
                  <ButtonLink href="/store" variant="redeemable" size="sm">
                    <StoreIcon style={{ width: 15, height: 15 }} />
                    <span>Acquire in Game Store</span>
                  </ButtonLink>
                </div>
              ))}
            </div>
          )}

          <p className={styles.disclaimer}>{EVENTS_COPY.storeAcquisitionNote}</p>
        </div>
      </ComicPanelCard>

      <p className={styles.disclaimer}>{EVENTS_COPY.illustrativeDisclaimer}</p>
    </div>
  );
}
