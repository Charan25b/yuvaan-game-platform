export interface RulesPointSystemSpec {
  id: "official" | "redeemable";
  title: string;
  subtitle: string;
  rules: string[];
}

export interface RulesSectionSpec {
  id: string;
  number: string;
  title: string;
  summary: string;
  bullets: string[];
  openDecisionNote?: string;
}

export const RULES_INTRO = {
  eyebrow: "Platform Guide",
  title: "Rules & Guide",
  lead: "Core rules for points, Game Credits, QR levels, leaderboards, rewards, and event passes.",
  quickLinks: [
    { id: "getting-started", label: "01. Getting Started" },
    { id: "point-systems", label: "02. Scoring & Credits" },
    { id: "levels-qr", label: "03. Campus Quest" },
    { id: "games-controls", label: "04. Games & Controls" },
    { id: "competition", label: "05. Leaderboards & Teams" },
    { id: "game-store", label: "06. Store & Rewards" },
    { id: "events-tickets", label: "07. Events & Tickets" },
  ],
} as const;

export const RULES_SECTIONS: Record<
  "gettingStarted" | "levels" | "games" | "competition" | "store" | "events",
  RulesSectionSpec
> = {
  gettingStarted: {
    id: "getting-started",
    number: "01",
    title: "Getting Started",
    summary:
      "Sign in with a student account to save points, credits, and inventory. You begin at Level 0 with full access to all Arena mini-games.",
    bullets: [
      "Onboarding sets your display name, handle, and avatar; your character and derived Team are assigned by event organizers.",
      "Private account info, Store Points, Game Credits, and inventory never appear on public player profiles.",
    ],
  },
  levels: {
    id: "levels-qr",
    number: "03",
    title: "Campus Quest & Levels",
    summary:
      "Your global level (0–6) sets your Official Competition Points cap across all mini-games—it never locks game access.",
    bullets: [
      "Campus QR codes (Level 0–5 QRs) unlock Levels 1–6 permanently and only once each.",
      "Level 0 QR unlocks Level 1 immediately; Level 1–5 QRs require reaching your current Official cap before unlocking the next level.",
      "Level 6 removes the Official Competition Points cap.",
      "Scan the required level QR before playing to make upcoming credited runs eligible for Official Points.",
    ],
    openDecisionNote:
      "Final Level 1–5 cap values and campus QR poster locations remain [OPEN DECISION].",
  },
  games: {
    id: "games-controls",
    number: "04",
    title: "Games & Controls",
    summary:
      "All three Arena mini-games remain playable at any level via Credited Runs or Decorative Mode.",
    bullets: [
      "Desktop uses Spacebar, Enter, Up Arrow, or Mouse Click depending on the game; mobile uses direct tap controls.",
      "Pause, Mute, Restart (new attempt), and Exit Confirmation appear inside the live gameplay shell when supported.",
      "Opening ?mode=decorative launches showcase play with 0 credit consumption and 0 points.",
    ],
  },
  competition: {
    id: "competition",
    number: "05",
    title: "Leaderboards & Teams",
    summary:
      "Individual and Team standings rank competitors strictly by Official Competition Points.",
    bullets: [
      "Individual Leaderboards sort players from highest Official Points down; public links open competition-only profiles.",
      "Each of the 4 Teams corresponds 1-to-1 to one organizer-assigned character; players cannot switch Teams.",
      "Final live competition schedule and qualification format will be posted on Home & Events.",
    ],
    openDecisionNote:
      "Final tie-breakers, team scoring formulas, and live-final qualification remain [OPEN DECISION].",
  },
  store: {
    id: "game-store",
    number: "06",
    title: "Game Store & Rewards",
    summary:
      "Spend Redeemable Game Points (Store Points) on merch, sponsor perks, coupons, and event tickets—open from Level 0.",
    bullets: [
      "Redeemed items log into My Profile -> Inventory Overview immediately.",
      "In Stock, Limited Stock, and Out of Stock rules apply to Store Point redemptions and placeholder cash options alike.",
    ],
    openDecisionNote:
      "Final stock limits, pricing, stall fulfilment procedures, and payment gateway remain [OPEN DECISION].",
  },
  events: {
    id: "events-tickets",
    number: "07",
    title: "Events & Tickets",
    summary:
      "Browse fest event schedules under Events and inspect owned event passes inside My Tickets.",
    bullets: [
      "Acquire Event Tickets from the Game Store using Store Points (or placeholder cash).",
      "Venue Entry Passes stay completely separate from Campus Quest Level QRs—tickets never unlock Quest Levels 1–6.",
    ],
    openDecisionNote:
      "Event schedules, venues, and real gate-entry QR generation remain [OPEN DECISION].",
  },
};

export const RULES_POINT_SYSTEMS: {
  sectionId: string;
  number: string;
  title: string;
  summary: string;
  systems: RulesPointSystemSpec[];
  openDecisionNote: string;
} = {
  sectionId: "point-systems",
  number: "02",
  title: "Scoring System & Game Credits",
  summary:
    "Yuvaan keeps Official Points, Store Points, Showcase Score, and Game Credits completely separate. Credited runs consume 1 Credit on launch.",
  systems: [
    {
      id: "official",
      title: "Official Competition Points",
      subtitle: "Leaderboards & Team Standing",
      rules: [
        "Requires a Credited Run (1 Game Credit) plus an unlocked Campus Quest Level with available cap room.",
        "Governs Individual and Team leaderboards; never spendable in the Game Store.",
      ],
    },
    {
      id: "redeemable",
      title: "Redeemable Game Points",
      subtitle: "Game Store Currency · +Game Credits",
      rules: [
        "Earned on any Credited Run (1 Game Credit), even at Level 0 or when your Official cap is reached.",
        "Spent exclusively in the Game Store; never counts toward rankings.",
        "0 Game Credits leaves all mini-games playable in free Decorative Mode (Showcase Score only).",
      ],
    },
  ],
  openDecisionNote:
    "Exact per-game point formulas, credit refill rates, and cap-overflow Store rules remain [OPEN DECISION].",
};
