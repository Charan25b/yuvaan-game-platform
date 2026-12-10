"use client";

import Image from "next/image";
import { useState } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import {
  CalendarIcon,
  StoreIcon,
  TicketIcon,
} from "@/components/ui/Icons";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import {
  deriveStudentTickets,
  EVENT_STATUS_FILTERS,
  EVENTS_COPY,
  formatEventStatusLabel,
  ILLUSTRATIVE_EVENTS,
} from "@/mock-data/fixtures/events.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import type { EventStatus } from "@/types/platform";
import styles from "./EventsView.module.css";

function getEventStatusTone(
  status: EventStatus
): "info" | "success" | "default" {
  if (status === "live") return "success";
  if (status === "upcoming") return "info";
  return "default";
}

export function EventsView() {
  const { snapshot, inventoryItems, isLoading, isEventsEmpty } =
    useMockSession();
  const [statusFilter, setStatusFilter] = useState<"all" | EventStatus>("all");

  if (isLoading) {
    return (
      <div className={styles.stack}>
        <SkeletonBlock width="42%" height="36px" />
        <SkeletonBlock width="100%" height="190px" />
        <SkeletonBlock width="100%" height="52px" />
        <SkeletonBlock width="100%" height="260px" />
      </div>
    );
  }

  const eventsList = isEventsEmpty ? [] : ILLUSTRATIVE_EVENTS;
  const studentTickets = deriveStudentTickets(inventoryItems, snapshot);

  const findOwnedTicketForEvent = (eventId: string) =>
    studentTickets.find((ticket) => ticket.event?.id === eventId) ?? null;

  const featuredEvent =
    eventsList.find((event) => event.isFeatured) ?? eventsList[0] ?? null;

  const filteredEvents =
    statusFilter === "all"
      ? eventsList
      : eventsList.filter((event) => event.status === statusFilter);

  return (
    <div className={styles.stack}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{EVENTS_COPY.eyebrow}</span>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{EVENTS_COPY.title}</h1>
          <div className={styles.headerActions}>
            <ButtonLink href="/tickets" variant="primary" size="sm">
              <TicketIcon style={{ width: 15, height: 15 }} />
              <span>
                My Tickets
                {snapshot.isAuthenticated ? ` (${studentTickets.length})` : ""}
              </span>
            </ButtonLink>
            <ButtonLink href="/store" variant="redeemable" size="sm">
              <StoreIcon style={{ width: 15, height: 15 }} />
              <span>Game Store</span>
            </ButtonLink>
          </div>
        </div>
        <p className={styles.subtitle}>{EVENTS_COPY.subtitle}</p>
      </header>

      {eventsList.length === 0 ? (
        <ComicPanelCard>
          <div className={styles.emptyWrap}>
            <BadgePill tone="warning">Schedule Pending</BadgePill>
            <h2 className={styles.sectionTitle}>
              No Yuvaan Events Published Yet
            </h2>
            <p className={styles.cardDesc}>
              The illustrative festival schedule is currently empty in this
              preview state. Check My Tickets or visit the Game Store to inspect
              other rewards.
            </p>
            <div className={styles.actionsRow}>
              <ButtonLink href="/tickets" variant="primary" size="sm">
                Open My Tickets
              </ButtonLink>
              <ButtonLink href="/store" variant="secondary" size="sm">
                Open Game Store
              </ButtonLink>
            </div>
          </div>
        </ComicPanelCard>
      ) : (
        <>
          {featuredEvent ? (
            <section className={styles.section} aria-label="Featured event">
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>Featured Event</h2>
                <span className={styles.sectionHint}>
                  Illustrative stage spotlight ([OPEN DECISION])
                </span>
              </div>

              <ComicPanelCard variant="accent">
                <div className={styles.featuredLayout}>
                  <div className={styles.artWrap}>
                    <Image
                      src={featuredEvent.imageSrc}
                      alt={featuredEvent.title}
                      width={320}
                      height={180}
                      className={styles.artImg}
                    />
                  </div>

                  <div className={styles.featuredBody}>
                    <div className={styles.badgesRow}>
                      <BadgePill tone="official">Featured</BadgePill>
                      <BadgePill tone="default">{featuredEvent.category}</BadgePill>
                      <BadgePill tone={getEventStatusTone(featuredEvent.status)}>
                        {formatEventStatusLabel(featuredEvent.status)}
                      </BadgePill>
                      {findOwnedTicketForEvent(featuredEvent.id) ? (
                        <BadgePill tone="redeemable">Ticket Owned</BadgePill>
                      ) : null}
                    </div>

                    <h3 className={styles.featuredTitle}>{featuredEvent.title}</h3>
                    <p className={styles.cardDesc}>
                      {featuredEvent.shortDescription}
                    </p>

                    <div className={styles.metaGrid}>
                      <span>
                        <strong>Date:</strong> {featuredEvent.dateLabel}
                      </span>
                      <span>
                        <strong>Time:</strong> {featuredEvent.timeLabel}
                      </span>
                      <span>
                        <strong>Venue:</strong> {featuredEvent.venue}
                      </span>
                    </div>

                    <div className={styles.actionsRow}>
                      <ButtonLink
                        href={`/events/${featuredEvent.id}`}
                        variant="primary"
                        size="sm"
                      >
                        <CalendarIcon style={{ width: 15, height: 15 }} />
                        <span>View Event Details</span>
                      </ButtonLink>

                      {(() => {
                        const owned = findOwnedTicketForEvent(featuredEvent.id);
                        return owned ? (
                          <ButtonLink
                            href={`/tickets/${encodeURIComponent(owned.inventoryId)}`}
                            variant="redeemable"
                            size="sm"
                          >
                            <TicketIcon style={{ width: 15, height: 15 }} />
                            <span>Open My Ticket</span>
                          </ButtonLink>
                        ) : null;
                      })()}
                    </div>
                  </div>
                </div>
              </ComicPanelCard>
            </section>
          ) : null}

          <section className={styles.section} aria-label="Event listings">
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Festival Schedule</h2>
              <span className={styles.sectionHint}>
                Showing {filteredEvents.length}{" "}
                {filteredEvents.length === 1 ? "event" : "events"}
              </span>
            </div>

            <div
              className={styles.filterBar}
              role="tablist"
              aria-label="Filter events by status"
            >
              {EVENT_STATUS_FILTERS.map((filter) => {
                const isActive = statusFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`${styles.filterBtn} ${
                      isActive ? styles.filterBtnActive : ""
                    }`.trim()}
                    onClick={() => setStatusFilter(filter.id)}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>

            {filteredEvents.length === 0 ? (
              <ComicPanelCard>
                <div className={styles.emptyWrap}>
                  <h3 className={styles.cardTitle}>
                    No Events Match This Filter
                  </h3>
                  <p className={styles.cardDesc}>
                    No illustrative events matched the selected status filter.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setStatusFilter("all")}
                  >
                    Show All Events
                  </Button>
                </div>
              </ComicPanelCard>
            ) : (
              <div className={styles.eventsGrid}>
                {filteredEvents.map((event) => {
                  const ownedTicket = findOwnedTicketForEvent(event.id);
                  return (
                    <ComicPanelCard key={event.id}>
                      <div className={styles.eventCardInner}>
                        <div className={styles.cardTop}>
                          <div className={styles.artWrap}>
                            <Image
                              src={event.imageSrc}
                              alt={event.title}
                              width={320}
                              height={180}
                              className={styles.artImg}
                            />
                          </div>

                          <div className={styles.badgesRow}>
                            <BadgePill tone="default">{event.category}</BadgePill>
                            <BadgePill tone={getEventStatusTone(event.status)}>
                              {formatEventStatusLabel(event.status)}
                            </BadgePill>
                            {ownedTicket ? (
                              <BadgePill tone="redeemable">
                                Ticket Owned
                              </BadgePill>
                            ) : null}
                          </div>

                          <h3 className={styles.cardTitle}>{event.title}</h3>
                          <p className={styles.cardDesc}>
                            {event.shortDescription}
                          </p>

                          <div className={styles.metaGrid}>
                            <span>
                              <strong>Date:</strong> {event.dateLabel}
                            </span>
                            <span>
                              <strong>Time:</strong> {event.timeLabel}
                            </span>
                            <span>
                              <strong>Venue:</strong> {event.venue}
                            </span>
                          </div>
                        </div>

                        <div className={styles.cardFooter}>
                          <span className={styles.reqLabel}>
                            {event.ticketRequirementLabel}
                          </span>
                          <div className={styles.actionsRow}>
                            <ButtonLink
                              href={`/events/${event.id}`}
                              variant="primary"
                              size="sm"
                            >
                              View Details
                            </ButtonLink>
                            {ownedTicket ? (
                              <ButtonLink
                                href={`/tickets/${encodeURIComponent(ownedTicket.inventoryId)}`}
                                variant="redeemable"
                                size="sm"
                              >
                                My Ticket
                              </ButtonLink>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </ComicPanelCard>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <footer className={styles.disclaimers}>
        <p>{EVENTS_COPY.illustrativeDisclaimer}</p>
        <p>{EVENTS_COPY.storeAcquisitionNote}</p>
      </footer>
    </div>
  );
}
