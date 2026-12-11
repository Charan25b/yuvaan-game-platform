"use client";

import { useRef } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { CloseIcon } from "@/components/ui/Icons";
import { useModalAccessibility } from "@/lib/useModalAccessibility";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./NotificationsDrawer.module.css";

export function NotificationsDrawer() {
  const { isNotificationsOpen, closeNotifications, notifications } = useMockSession();
  const drawerRef = useRef<HTMLDivElement | null>(null);

  useModalAccessibility({
    isOpen: isNotificationsOpen,
    containerRef: drawerRef,
    onClose: closeNotifications,
  });

  if (!isNotificationsOpen) {
    return null;
  }

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-drawer-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closeNotifications();
        }
      }}
    >
      <div className={styles.drawer} ref={drawerRef}>
        <div className={styles.header}>
          <h2 id="notifications-drawer-title">Activity &amp; Alerts</h2>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={closeNotifications}
            aria-label="Close notifications drawer"
          >
            <CloseIcon style={{ width: 18, height: 18 }} />
          </button>
        </div>

        {notifications.length === 0 ? (
          <div className={styles.empty}>
            No recent activity alerts yet.
          </div>
        ) : (
          <div className={styles.list}>
            {notifications.map((item) => (
              <article key={item.id} className={styles.item}>
                <div className={styles.itemHead}>
                  <BadgePill tone={item.tone}>{item.title}</BadgePill>
                  <span className={styles.time}>{item.timeLabel}</span>
                </div>
                <p className={styles.detail}>{item.detail}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
