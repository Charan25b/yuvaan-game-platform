import type {
  OwnerInventoryItem,
  PlayerSessionSnapshot,
  StoreCategoryId,
  StoreRewardItem,
} from "@/types/platform";

export const STORE_COPY = {
  eyebrow: "Game Store",
  title: "Game Store",
  subtitle:
    "Spend Redeemable Game Points on merch, sponsor perks, coupons, and event passes. Open at every level.",
  officialExclusionNote:
    "Store Points only — Official Competition Points and Showcase scores cannot be spent here.",
  catalogueDisclaimer:
    "Prices, stock labels, and redemption limits are mock placeholders ([OPEN DECISION]).",
  realMoneyDisclaimer:
    "Cash checkout is a UI placeholder only ([OPEN DECISION]); no payment is processed.",
  ticketDisclaimer:
    "Redeemed Event Tickets appear in My Profile Inventory (placeholder pass, no QR generated).",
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
    title: "Merch Item 1",
    category: "merchandise",
    categoryLabel: "Yuvaan Merchandise",
    shortDescription: "Official fest pullover. Redeem with Store Points or cash placeholder.",
    details: [
      "Pickup booth and sizing confirmation pending final store rules ([OPEN DECISION]).",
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
    title: "Merch Item 2",
    category: "merchandise",
    categoryLabel: "Yuvaan Merchandise",
    shortDescription: "Team 1 enamel pin. Currently out of stock (mock).",
    details: [
      "Out-of-stock test item — cannot be redeemed with Store Points or placeholder checkout.",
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
    title: "Sponsor Reward 1",
    category: "sponsor",
    categoryLabel: "Sponsor Rewards",
    shortDescription: "Single beverage pass at the festival sponsor stall.",
    details: [
      "Available from Level 0; booth pickup limits remain [OPEN DECISION].",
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
    title: "Sponsor Reward 2",
    category: "sponsor",
    categoryLabel: "Sponsor Rewards",
    shortDescription: "20% partner accessory discount at the sponsor booth.",
    details: [
      "Limited mock stock; sponsor booth terms remain [OPEN DECISION].",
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
    title: "Coupon 1",
    category: "coupons",
    categoryLabel: "Coupons",
    shortDescription: "₹150 off selected fest merchandise at campus booths.",
    details: [
      "Logs to Profile Inventory; minimum spend and stacking rules remain [OPEN DECISION].",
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
    title: "Coupon 2",
    category: "coupons",
    categoryLabel: "Coupons",
    shortDescription: "Meal combo voucher for participating campus food stalls.",
    details: [
      "Logs to Profile Inventory; participating stalls and expiry remain [OPEN DECISION].",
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
    title: "Ticket 1",
    category: "tickets",
    categoryLabel: "Event Tickets",
    shortDescription: "Priority auditorium seating pass for Event 1.",
    details: [
      "Adds a pass to My Tickets & Inventory; gate QR issuance is deferred ([OPEN DECISION]).",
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
    title: "Ticket 2",
    category: "tickets",
    categoryLabel: "Event Tickets",
    shortDescription: "Priority entry pass for Event 2 at the main stage.",
    details: [
      "Limited mock stock; adds a pass to My Tickets (gate QR deferred [OPEN DECISION]).",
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
    title: "Coupon 1",
    category: "Merch Coupon",
    statusLabel: "Ready in Inventory",
    acquisitionMethod: "mock-seed",
    acquiredAtLabel: "Seeded Mock Item",
    detailNote: "Redeemed via Illustrative Session Preset.",
  },
  {
    id: "inv-seed-sponsor-drink",
    rewardId: "sponsor-drink-pass",
    title: "Sponsor Reward 1",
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
  snapshot: PlayerSessionSnapshot
): OwnerInventoryItem[] {
  if (
    !snapshot.isAuthenticated ||
    !snapshot.player ||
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
