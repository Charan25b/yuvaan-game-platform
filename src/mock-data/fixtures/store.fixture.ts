import type {
  DevPresetId,
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  StoreCategoryId,
  StoreRewardItem,
} from "@/types/platform";

export const STORE_COPY = {
  eyebrow: "Yuvaan Game Store",
  title: "Game Store & Rewards",
  subtitle:
    "Redeem earned Redeemable Game Points for Yuvaan merchandise, sponsor perks, coupons, and event passes. Open at every level—no QR unlocks required.",
  officialExclusionNote:
    "Official Competition Points and Decorative / Showcase Score can never be spent in the Game Store. Only Redeemable Game Points apply.",
  catalogueDisclaimer:
    "Reward point prices, availability labels, rupee placeholders, and redemption rules are illustrative mock fixtures ([OPEN DECISION]).",
  realMoneyDisclaimer:
    "Real-money checkout is a frontend placeholder only ([OPEN DECISION]). No Razorpay widget or real payment is processed.",
  ticketDisclaimer:
    "Redeemed Event Tickets appear inside My Profile -> Inventory Overview as placeholder passes without QR code generation.",
} as const;

export const STORE_CATEGORIES: { id: StoreCategoryId; label: string }[] = [
  { id: "all", label: "All Rewards" },
  { id: "merchandise", label: "Yuvaan Merchandise" },
  { id: "sponsor", label: "Sponsor Rewards" },
  { id: "coupons", label: "Coupons" },
  { id: "tickets", label: "Event Tickets" },
];

export const STORE_REWARD_CATALOGUE: StoreRewardItem[] = [
  {
    id: "merch-astral-hoodie",
    title: "Astral Hoodie — Yuvaan 2027 Edition",
    category: "merchandise",
    categoryLabel: "Yuvaan Merchandise",
    shortDescription:
      "Midweight fest pullover stamped with the Yuvaan 2027 Comic-Con geometric emblem.",
    details: [
      "Redeemable exclusively with Redeemable Game Points or placeholder cash option (illustrative).",
      "Campus merch desk pickup size confirmation handled after final store rules ([OPEN DECISION]).",
      "Limit rules and final stock allocation remain undecided ([OPEN DECISION]).",
    ],
    imageSrc: "/assets/store-merch.svg",
    redeemableCost: 550,
    illustrativeCashPriceInr: 799,
    availability: "available",
    availabilityNote: "In Stock (Mock)",
    isFeatured: true,
    inventoryCategory: "Yuvaan Merchandise",
  },
  {
    id: "merch-ember-pin",
    title: "Ember Forge Enamel Crest Pin",
    category: "merchandise",
    categoryLabel: "Yuvaan Merchandise",
    shortDescription:
      "Collector metallic crest pin inspired by early Yuvaan faction insignia.",
    details: [
      "Currently marked Out of Stock in this mock store fixture for availability state testing.",
      "Neither Redeemable Game Points nor placeholder orders can claim out-of-stock rewards.",
    ],
    imageSrc: "/assets/store-merch.svg",
    redeemableCost: 90,
    illustrativeCashPriceInr: null,
    availability: "out-of-stock",
    availabilityNote: "Out of Stock (Mock)",
    isFeatured: false,
    inventoryCategory: "Yuvaan Merchandise",
  },
  {
    id: "sponsor-drink-pass",
    title: "Nebula Roasters Campus Drink Pass",
    category: "sponsor",
    categoryLabel: "Sponsor Rewards",
    shortDescription:
      "Single beverage reward token redeemable at the festival sponsor kiosk.",
    details: [
      "Available immediately starting from Level 0 (no QR unlocking required).",
      "Physical stall redemption procedure and daily cap remain [OPEN DECISION].",
    ],
    imageSrc: "/assets/store-sponsor.svg",
    redeemableCost: 140,
    illustrativeCashPriceInr: null,
    availability: "available",
    availabilityNote: "In Stock (Mock)",
    isFeatured: true,
    inventoryCategory: "Sponsor Reward",
  },
  {
    id: "sponsor-gear-perk",
    title: "Partner Gaming Peripherals 20% Perk",
    category: "sponsor",
    categoryLabel: "Sponsor Rewards",
    shortDescription:
      "Sponsor partner discount token for accessories showcased at the Arena booth.",
    details: [
      "Limited mock quantity remaining during fest preview.",
      "Sponsor terms and booth verification rules remain [OPEN DECISION].",
    ],
    imageSrc: "/assets/store-sponsor.svg",
    redeemableCost: 280,
    illustrativeCashPriceInr: null,
    availability: "low-stock",
    availabilityNote: "Limited Stock (Mock)",
    isFeatured: false,
    inventoryCategory: "Sponsor Reward",
  },
  {
    id: "coupon-merch-150",
    title: "Yuvaan Merch Stall ₹150 Off Coupon",
    category: "coupons",
    categoryLabel: "Coupons",
    shortDescription:
      "Applies an illustrative ₹150 discount toward selected official fest tees at campus booths.",
    details: [
      "Accessible at any player level using Redeemable Game Points.",
      "Adds a mock Merch Coupon entry into My Profile -> Inventory Overview.",
      "Minimum cart rules and stacking remain [OPEN DECISION].",
    ],
    imageSrc: "/assets/store-coupon.svg",
    redeemableCost: 120,
    illustrativeCashPriceInr: null,
    availability: "available",
    availabilityNote: "In Stock (Mock)",
    isFeatured: false,
    inventoryCategory: "Merch Coupon",
  },
  {
    id: "coupon-food-combo",
    title: "Fest Food Court Combo Coupon",
    category: "coupons",
    categoryLabel: "Coupons",
    shortDescription:
      "Illustrative meal voucher valid across participating student food court stalls.",
    details: [
      "Spend Redeemable Game Points only; Official Competition Points never decrease.",
      "Final participating stalls and validity window remain [OPEN DECISION].",
    ],
    imageSrc: "/assets/store-coupon.svg",
    redeemableCost: 180,
    illustrativeCashPriceInr: null,
    availability: "available",
    availabilityNote: "In Stock (Mock)",
    isFeatured: false,
    inventoryCategory: "Merch Coupon",
  },
  {
    id: "ticket-finale-showcase",
    title: "Comic-Con Finale Showcase Pass",
    category: "tickets",
    categoryLabel: "Event Tickets",
    shortDescription:
      "Priority student seating entry for the main auditorium evening showcase.",
    details: [
      "Adds an Event Ticket entry directly to My Profile -> Inventory Overview.",
      "Does NOT generate a ticket QR code in this frontend-only phase ([OPEN DECISION]).",
      "Supports both Redeemable Game Points and an illustrative real-money placeholder.",
    ],
    imageSrc: "/assets/store-ticket.svg",
    redeemableCost: 320,
    illustrativeCashPriceInr: 249,
    availability: "available",
    availabilityNote: "In Stock (Mock)",
    isFeatured: true,
    inventoryCategory: "Event Ticket",
  },
  {
    id: "ticket-night-arena",
    title: "Night Arena Pro-Show Priority Entry",
    category: "tickets",
    categoryLabel: "Event Tickets",
    shortDescription:
      "Special access ticket to the Yuvaan 2027 pro-show and live stage finale.",
    details: [
      "Limited mock release for high-balance Redeemable Game Point earners or placeholder checkout.",
      "Ticket verification and QR pass issuance remain [OPEN DECISION].",
    ],
    imageSrc: "/assets/store-ticket.svg",
    redeemableCost: 600,
    illustrativeCashPriceInr: 499,
    availability: "low-stock",
    availabilityNote: "Limited Stock (Mock)",
    isFeatured: false,
    inventoryCategory: "Event Ticket",
  },
];

const SEEDED_ACTIVE_INVENTORY: OwnerInventoryItem[] = [
  {
    id: "inv-seed-merch-coupon",
    rewardId: "coupon-merch-150",
    title: "Yuvaan Merch Stall ₹150 Off Coupon",
    category: "Merch Coupon",
    statusLabel: "Ready in Inventory",
    acquisitionMethod: "mock-seed",
    acquiredAtLabel: "Seeded Mock Item",
    detailNote: "Redeemed via Illustrative Session Preset.",
  },
  {
    id: "inv-seed-sponsor-drink",
    rewardId: "sponsor-drink-pass",
    title: "Nebula Roasters Campus Drink Pass",
    category: "Sponsor Reward",
    statusLabel: "Mock Item",
    acquisitionMethod: "mock-seed",
    acquiredAtLabel: "Seeded Mock Item",
    detailNote: "Placeholder sponsor perk for active competitor testing.",
  },
];

/**
 * Returns deterministic illustrative initial inventory for a mock session snapshot.
 */
export function getInitialInventoryForSnapshot(
  snapshot: PlayerSessionSnapshot,
  presetId: DevPresetId
): OwnerInventoryItem[] {
  if (
    !snapshot.isAuthenticated ||
    !snapshot.player ||
    presetId === "empty-zero-state" ||
    presetId === "level-0-explorer" ||
    (snapshot.levelInfo.currentLevel === 0 &&
      snapshot.balances.officialPoints === 0) ||
    snapshot.balances.redeemablePoints === 0
  ) {
    return [];
  }

  return snapshot.levelInfo.currentLevel >= 3
    ? SEEDED_ACTIVE_INVENTORY
    : [SEEDED_ACTIVE_INVENTORY[1]];
}
