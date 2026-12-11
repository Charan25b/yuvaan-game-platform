# Yuvaan 2027 Game Platform — Content Audit & UX Simplification Report

**Branch:** `phase-3.16-visual-upgrade`  
**Principle:** **Less reading. More playing.**  
**Scope:** Player-facing copy cleanup, removal of speculative lore/mechanics, consolidation of `Rules & Guide`, retention of decision-point contextual guidance, and dev-only realistic string stress testing (excluding visual styling rework).

---

## 1. Content Decisions Summary Across Pages & Modules

| Page / Module | Original Content / Purpose | Decision | Replacement / Outcome | Reason |
|---|---|---|---|---|
| **Home Dashboard** (`home.fixture.ts`, `HomeDashboardView.tsx`) | `"Welcome, "` greeting prefix, verbose banner copy, and wordy Level 0/6 quest explanations | **Shortened / Removed** | Player display name shown directly (`Yuvaan 2027 Campus Quest` when logged out); short Level 0/6 action cues; `"Schedule and qualification rules coming soon."` | Eliminates filler words and makes hero identity and next actions immediate |
| **Game Arena & Pre-Game** (`games.fixture.ts`, `ArenaView.tsx`, `PreGameDrawer.tsx`) | Multi-sentence game taglines, 3-bullet instructions, and verbose 3-currency eligibility sentences | **Shortened / Retained Core** | Crisp 1-line objectives, 2-bullet instructions, clear `"Uses 1 credit · Counts toward eligible Official & Store Points"` / `"Free play · Showcase score only"` states | Keeps credit consumption, QR gating, and 3-way point distinction scannable before starting a run |
| **Gameplay Shell & Post-Game** (`GameplayShell.tsx`, `PostGameResults.tsx`, `mockClient.ts`) | Long overlay dialogs, repetitive restart warnings, and multi-clause outcome labels | **Shortened / Retained Rule Cues** | Short launch/pause/exit/restart prompts and concise QR scan recovery prompts | Keeps in-stage interruptions minimal while preserving accidental-forfeit and credit warnings |
| **Levels & QR Quest** (`levels.fixture.ts`) | Fantasy-flavored tier descriptions alongside cap rules | **Shortened / Retained** | Factual cap and unlock rules with concise `Levels & QR Quest` header copy | Replaces thematic lore with exact progression requirements |
| **Onboarding & Auth** (`auth.fixture.ts`, `onboarding.fixture.ts`, `AuthGateView.tsx`, `OnboardingView.tsx`) | `"Mock Student Gate"` badge, flavor character bios implying speed/arcade perks, wordy step prompts | **Shortened / Rewritten** | `"Student Access"` badge, `"Cosmetic ... identity card (no gameplay stats or bonuses)"`, brief step hints | Prevents players from assuming unimplemented character stats or bonuses |
| **Leaderboards & Team Hub** (`leaderboard.fixture.ts`, `factions.fixture.ts`, `LeaderboardsView.tsx`, `TeamHubView.tsx`) | Fantasy team mottos/lore and playstyle descriptions; long guest/pending explanations | **Shortened / Retained Provisional Rules** | Factual team competition framing, short Guest Preview and Team Pending banners | Avoids fake team attributes while keeping official scoring and guest privacy clear |
| **Profiles & Badges** (`profile.fixture.ts`, `MyProfileView.tsx`, `PublicPlayerProfileView.tsx`) | `"Achievements"` / `"Unlocked Achievements"` labels, wordy empty notices and badge prose | **Shortened / Terminology Aligned** | Renamed UI headings to `Badges` / `Unlocked Badges`; concise `Badge 1`–`Badge 5` milestone text; explicit signed-out privacy summary | Matches simplified naming while clarifying private vs public profile boundaries |
| **Game Store & Vouchers** (`store.fixture.ts`, `qrAndVouchers.ts`) | Fictional sponsor/merch lore and dense voucher/disclaimer prose | **Removed Lore / Retained Terms** | Clean reward purpose, clear cost/stock status, short `[OPEN DECISION]` pickup/stacking notes, concise cash-placeholder confirmation | Preserves critical purchase and `[OPEN DECISION]` conditions without flavor bloat |
| **Events & Tickets** (`events.fixture.ts`, `EventsView.tsx`, `MyTicketsView.tsx`, `TicketDetailView.tsx`) | Multi-paragraph fest lore in schedule cards and verbose empty/QR-placeholder text | **Shortened / Retained Logistics** | Concise dates, times, venues, ticket links, and Venue Entry QR vs Campus Quest QR boundary | Makes schedules scannable while keeping inactive gate QR disclaimers unambiguous |
| **QR Scanner & Errors** (`qrAndVouchers.ts`, `mockClient.ts`) | Long scanner error and mock-outcome paragraphs | **Shortened / Retained Actionability** | Short problem + next-step copy for camera permission denial, HTTPS requirement, ticket ref vs quest QR mismatch, and invalid input | Preserves immediate troubleshooting guidance on failure states |
| **Rules & Guide** (`rules.fixture.ts`, `RulesView.tsx`) | Duplicated / spread-out rule copy across overlapping sections | **Relocated / Consolidated** | Unified into **7 non-redundant sections** (`01. Getting Started` through `07. Events & Tickets`), keeping `#competition` deep link for `LiveCompetitionBanner` | Single clean reference page without bloating action screens |

---

## 2. Rules & Guide Consolidation (`rules.fixture.ts`, `RulesView.tsx`)

Consolidated `RULES_SECTIONS` into 7 focused sections while preserving `/rules#competition`:
1. `01. Getting Started` — Campus Quest + mini-game overview and Level 0 start.
2. `02. Scoring System & Game Credits` — Strict separation of Official Competition Points, Redeemable Game Points, Decorative / Showcase Score, and Game Credits.
3. `03. Campus Quest & Levels` — Level 0–6 progression, permanent once-per-player physical QR unlocks, and score-cap behavior.
4. `04. Games & Controls` — Open game access regardless of level plus desktop keyboard and mobile touch overview.
5. `05. Leaderboards & Teams` (`id="competition"`) — Individual vs team standings, pending assignment rules, and Final Live Competition placeholder.
6. `06. Game Store & Rewards` — Redeemable Points usage, merch/sponsor/coupon categories, and owner voucher behavior.
7. `07. Events & Tickets` — Schedule browsing, ticket passes, and distinction between future Venue Entry QR and Campus Quest QR.

---

## 3. Contextual Guidance Retained at Decision Points

To avoid creating a "Rules Graveyard" where critical rules disappear from action flows, concise inline guidance was explicitly retained at decision points:
- **Pre-Game & Gameplay (`PreGameDrawer`, `GameplayShell`, `PostGameResults`):** `1 Credit` consumption before launch, Free Play / Decorative `0 pts` notice, Level `0` / cap-reached `Scan Level X QR` cues, and accidental-exit/restart credit warnings.
- **Game Store & Vouchers (`RewardDetailDrawer`, `RewardVoucherDrawer`, `store.fixture.ts`):** `Official Competition Points cannot be spent in the Store`, out-of-stock states, placeholder cash notices, and `[OPEN DECISION]` booth redemption conditions.
- **Profiles & Leaderboards (`MyProfileView`, `PublicPlayerProfileView`, `TeamHubView`):** Private owner data boundary (`Store Points`, `Game Credits`, contact details, inventory stay private) and Guest roster restriction.
- **Events & Tickets (`EventsView`, `EventDetailView`, `MyTicketsView`, `TicketDetailView`):** Venue Entry QR inactive placeholder notice vs Campus Quest QR scanner.
- **QR Scanner (`QrScannerModal`, `qrAndVouchers.ts`, `mockClient.ts`):** Problem + next-action recovery strings for denied camera access, insecure context, wrong code format, and ticket-vs-quest code confusion.

---

## 4. Simple Naming & Dev-Only Stress Extensions

- Preserved simple type-based placeholder names (`Player 1..28`, `Team 1..3`, `Character A..D`, `Level 0..6`, `Badge 1..5`, `Coupon 1..2`, `Merch Item 1..2`, `Sponsor Reward 1..2`, `Ticket 1..3`, `Event 1..4`) across standard fixtures and default UI views.
- Extended dev-only preset `long-name-stress-test` in `src/mock-data/fixtures/devLeaderboardPresets.fixture.ts` with realistic long inventory titles (`"Sponsor Coupon: ₹150 Off Official Fest Merchandise Booth"` and `"Limited Edition Heavyweight Yuvaan 2027 Campus Pullover"`) alongside the existing ~40-character player/team/character/level stress strings for layout overflow verification in development builds only.
