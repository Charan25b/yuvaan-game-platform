import type { SVGProps } from "react";

export type IconName =
  | "home"
  | "arena"
  | "quest"
  | "ranks"
  | "team"
  | "user"
  | "bell"
  | "qr"
  | "camera-switch"
  | "close"
  | "search"
  | "settings"
  | "check"
  | "success"
  | "error"
  | "alert"
  | "calendar"
  | "ticket"
  | "rules"
  | "store"
  | "arrow-right"
  | "arrow-left"
  | "volume-on"
  | "volume-off"
  | "pause"
  | "play"
  | "eye"
  | "eye-off"
  | "official"
  | "redeemable"
  | "showcase";

export type IconSize = 16 | 20 | 24 | 32;

export interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: IconSize | number;
  label?: string;
}

type GlyphProps = Omit<SVGProps<SVGSVGElement>, "name"> & {
  size?: IconSize | number;
  label?: string;
};

function IconGlyph({ name }: { name: IconName }) {
  switch (name) {
    case "home":
      return (
        <>
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5.5 9.5V20a1 1 0 0 0 1 1h4v-5.5h3V21h4a1 1 0 0 0 1-1V9.5" />
        </>
      );
    case "arena":
      return (
        <>
          <rect x="2.5" y="6.5" width="19" height="11" rx="4.5" />
          <path d="M7.5 10v4M5.5 12h4" />
          <circle cx="16.5" cy="10.8" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="14.5" cy="13.2" r="1.1" fill="currentColor" stroke="none" />
        </>
      );
    case "quest":
      return (
        <>
          <path d="M5 4h11l4 4v12H5V4Z" />
          <path d="M16 4v4h4" />
          <path d="M9 12.5l2 2 4-4" />
        </>
      );
    case "ranks":
      return (
        <>
          <path d="M8 21h8M12 17v4" />
          <path d="M6 4h12v5a6 6 0 0 1-12 0V4Z" />
          <path d="M6 6H3.5a1.5 1.5 0 0 0-1.5 1.5v1A3.5 3.5 0 0 0 5.5 12H6M18 6h2.5A1.5 1.5 0 0 1 22 7.5v1A3.5 3.5 0 0 1 18.5 12H18" />
        </>
      );
    case "team":
      return (
        <>
          <path d="M12 3l8 3.5v6c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10v-6L12 3Z" />
          <path d="M12 8.5v7M9 11.5l3-3 3 3" />
        </>
      );
    case "user":
      return (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20.5c1.3-3.6 4.1-5.5 7.5-5.5s6.2 1.9 7.5 5.5" />
        </>
      );
    case "bell":
      return (
        <>
          <path d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 4.5 2 6 2 6H4.5s2-1.5 2-6Z" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </>
      );
    case "qr":
      return (
        <>
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
          <rect x="7.5" y="7.5" width="3.5" height="3.5" />
          <rect x="13" y="7.5" width="3.5" height="3.5" />
          <rect x="7.5" y="13" width="3.5" height="3.5" />
          <path d="M13 13h3.5v3.5H13" />
        </>
      );
    case "camera-switch":
      return (
        <>
          <path d="M4 8a2 2 0 0 1 2-2h2l1.2-1.8a1 1 0 0 1 .8-.4h4a1 1 0 0 1 .8.4L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z" />
          <path d="M9.5 11.5a3.5 3.5 0 0 1 5.5-1M14.5 14.5a3.5 3.5 0 0 1-5.5 1" />
          <path d="M15 8.5v2.2h-2.2M9 17.5v-2.2h2.2" />
        </>
      );
    case "close":
      return <path d="M6 6l12 12M18 6L6 18" />;
    case "search":
      return (
        <>
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
        </>
      );
    case "settings":
      return (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3.5v2M12 18.5v2M4.8 7.8l1.7 1M17.5 15.2l1.7 1M3.5 12h2M18.5 12h2M4.8 16.2l1.7-1M17.5 8.8l1.7-1" />
        </>
      );
    case "check":
      return <path d="M5 12.5l4.5 4.5L19 7.5" />;
    case "success":
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 12.5l2.5 2.5 4.8-5.2" />
        </>
      );
    case "error":
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6" />
        </>
      );
    case "alert":
      return (
        <>
          <path d="M12 3.5L2.8 19.5h18.4L12 3.5Z" />
          <path d="M12 9.5v4.5M12 16.8v.4" />
        </>
      );
    case "calendar":
      return (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2.5" />
          <path d="M8 3v4M16 3v4M3 10h18" />
        </>
      );
    case "ticket":
      return (
        <>
          <path d="M4 7.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.3a2.2 2.2 0 0 0 0 4.4v2.3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.3a2.2 2.2 0 0 0 0-4.4V7.5Z" />
          <path d="M14.5 6v12" strokeDasharray="2.5 2.5" />
        </>
      );
    case "rules":
      return (
        <>
          <circle cx="12" cy="12" r="9.5" />
          <path d="M9.6 9.3a2.6 2.6 0 0 1 4.9.9c0 1.6-2.5 2.1-2.5 3.8" />
          <circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none" />
        </>
      );
    case "store":
      return (
        <>
          <path d="M4 9h16l-1.2 10.2a1.5 1.5 0 0 1-1.5 1.3H6.7a1.5 1.5 0 0 1-1.5-1.3L4 9Z" />
          <path d="M8.5 9V6.5a3.5 3.5 0 0 1 7 0V9" />
        </>
      );
    case "arrow-right":
      return (
        <>
          <path d="M5 12h14" />
          <path d="M13 6l6 6-6 6" />
        </>
      );
    case "arrow-left":
      return (
        <>
          <path d="M19 12H5" />
          <path d="M11 6l-6 6 6 6" />
        </>
      );
    case "volume-on":
      return (
        <>
          <path d="M4 9.5h3.8L12.5 5v14l-4.7-4.5H4V9.5Z" />
          <path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.8a7.5 7.5 0 0 1 0 10.4" />
        </>
      );
    case "volume-off":
      return (
        <>
          <path d="M4 9.5h3.8L12.5 5v14l-4.7-4.5H4V9.5Z" />
          <path d="M16.5 9.5l4 5M20.5 9.5l-4 5" />
        </>
      );
    case "pause":
      return (
        <>
          <rect x="6.5" y="5" width="3.5" height="14" rx="1" />
          <rect x="14" y="5" width="3.5" height="14" rx="1" />
        </>
      );
    case "play":
      return <path d="M7 5.5l11 6.5-11 6.5V5.5Z" />;
    case "eye":
      return (
        <>
          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
          <circle cx="12" cy="12" r="2.8" />
        </>
      );
    case "eye-off":
      return (
        <>
          <path d="M3.5 3.5l17 17" />
          <path d="M9.9 5.3A9.7 9.7 0 0 1 12 5c6 0 9.5 7 9.5 7a16.6 16.6 0 0 1-3.2 4.1M6.2 7.5A15.8 15.8 0 0 0 2.5 12s3.5 6 9.5 6c1.5 0 2.9-.3 4.1-.9" />
        </>
      );
    case "official":
      return (
        <>
          <polygon
            points="12,2.4 20.4,7.2 20.4,16.8 12,21.6 3.6,16.8 3.6,7.2"
            fill="var(--score-official-fill)"
            stroke="var(--border-strong)"
          />
          <path d="M8.4 13.6L12 9.4l3.6 4.2" stroke="var(--border-strong)" />
        </>
      );
    case "redeemable":
      return (
        <>
          <circle
            cx="12"
            cy="12"
            r="9.4"
            fill="var(--score-redeemable-fill)"
            stroke="var(--border-strong)"
          />
          <circle
            cx="12"
            cy="12"
            r="6.8"
            fill="none"
            stroke="var(--score-redeemable-text)"
            strokeWidth="1.2"
            strokeDasharray="2.5 2.5"
          />
          <path
            d="M8.8 8.2L12 12.6M15.2 8.2L12 12.6M12 12.6V17.2"
            stroke="var(--border-strong)"
            strokeWidth="2.1"
          />
        </>
      );
    case "showcase":
      return (
        <polygon
          points="12,3 14.5,9.5 21,12 14.5,14.5 12,21 9.5,14.5 3,12 9.5,9.5"
          fill="var(--score-decorative-bg)"
          stroke="var(--border-strong)"
        />
      );
  }
}

/**
 * Shared geometric icon primitive across Yuvaan navigation, actions, and status feedback.
 */
export function Icon({
  name,
  size = 24,
  label,
  className,
  style,
  ...rest
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      className={className}
      style={style}
      {...rest}
    >
      <IconGlyph name={name} />
    </svg>
  );
}

/* Original Yuvaan brand symbols & named compatibility helpers */
export function OfficialPointsMark(props: GlyphProps) {
  return <Icon name="official" size={24} {...props} />;
}

export function RedeemableCoinMark(props: GlyphProps) {
  return <Icon name="redeemable" size={24} {...props} />;
}

export function ShowcaseStarMark(props: GlyphProps) {
  return <Icon name="showcase" size={24} {...props} />;
}

export function HomeIcon(props: GlyphProps) {
  return <Icon name="home" size={24} {...props} />;
}

export function ArenaIcon(props: GlyphProps) {
  return <Icon name="arena" size={24} {...props} />;
}

export function QrScanIcon(props: GlyphProps) {
  return <Icon name="qr" size={24} {...props} />;
}

export function RanksIcon(props: GlyphProps) {
  return <Icon name="ranks" size={24} {...props} />;
}

export function StoreIcon(props: GlyphProps) {
  return <Icon name="store" size={24} {...props} />;
}

export function LevelIcon(props: GlyphProps) {
  return <Icon name="quest" size={24} {...props} />;
}

export function FactionIcon(props: GlyphProps) {
  return <Icon name="team" size={24} {...props} />;
}

export function RulesIcon(props: GlyphProps) {
  return <Icon name="rules" size={24} {...props} />;
}

export function UserIcon(props: GlyphProps) {
  return <Icon name="user" size={24} {...props} />;
}

export function BellIcon(props: GlyphProps) {
  return <Icon name="bell" size={24} {...props} />;
}

export function OfficialShieldIcon(props: GlyphProps) {
  return <OfficialPointsMark {...props} />;
}

export function RedeemableGemIcon(props: GlyphProps) {
  return <RedeemableCoinMark {...props} />;
}

export function CloseIcon(props: GlyphProps) {
  return <Icon name="close" size={24} {...props} />;
}

export function AlertIcon(props: GlyphProps) {
  return <Icon name="alert" size={24} {...props} />;
}

export function CalendarIcon(props: GlyphProps) {
  return <Icon name="calendar" size={24} {...props} />;
}

export function TicketIcon(props: GlyphProps) {
  return <Icon name="ticket" size={24} {...props} />;
}

export function ArrowRightIcon(props: GlyphProps) {
  return <Icon name="arrow-right" size={24} {...props} />;
}
