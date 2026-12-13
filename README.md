# Yuvaan 2027 — Game Platform

Interactive campus quest, leaderboard, reward store, and mini-game hub web frontend for **Yuvaan 2027 (IIIT Guwahati)**.

> **Frontend / Mock-Data Stage:** This repository currently implements the full student-facing UI, client state coordinator, scoring/economy rules, character-to-Team assignment rules, QR classification, and `sessionStorage` persistence using illustrative mock fixtures and simulated async services. There is **no backend API, database, real authentication, or real mini-game integration yet**.

---

## Project Overview

The application supports the complete player loop in mock mode:

- **Authentication & Onboarding** (`/auth`, `/onboarding`): Mock college-domain sign-in (`@iiitg.ac.in`), registration, password reset simulation, handle availability check, and read-only organizer-assigned character + derived Team pass confirmation.
- **Home Dashboard** (`/`): Displays player identity, character & derived Team standing, **Official Competition Points** (level-capped competition score), **Redeemable Game Points** (store currency), **Available Game Credits**, QR level progression, featured events, and recent activity.
- **Game Arena & Gameplay Shell** (`/arena`, `/play/[gameId]`): Pre-game eligibility & credit breakdown drawer (`PreGameDrawer`), credited vs. decorative (`?mode=decorative`) runs, temporary mock gameplay adapter (`MockSandboxAdapter`), abandonment/timeout recovery, and post-game breakdown (`PostGameResults`). Guest users are blocked from starting gameplay.
- **Levels & Campus Quest QR** (`/levels` + global QR modal): Sequential Level `0` → Level `6` progression via camera (`jsqr`) or manual QR entry (`YUVAAN-LVL-0` through `YUVAAN-LVL-5`), level-cap enforcement, and separation from event ticket codes (`YVN27-*`).
- **Leaderboards & Team Hub** (`/leaderboards`, `/factions`): Strictly 4 characters mapped 1-to-1 to 4 Teams (`Team 1`–`Team 4`), derived Team totals matching verified member sums, public Top 3 highlights, and signed-in full Team rosters.
- **Player Profiles** (`/profile`, `/players/[playerId]`): Private owner view (credits, Store points, email/phone if present, inventory) strictly isolated from public player profiles.
- **Game Store, Events & Tickets** (`/store`, `/events`, `/events/[eventId]`, `/tickets`, `/tickets/[ticketId]`): Redeemable points store, item/ticket vouchers, and event lineup/ticket passes.
- **Rules & Guide** (`/rules`): Concise summary of the three score/credit systems, QR caps, 4-Team character assignment, Store rewards, and event passes.

---

## Local Setup & Requirements

- **Runtime verified:** Node.js `v24.14.0` and npm `11.9.0` (ES2022 / React 19 / Next.js `16.5.0`).
- **Environment variables:** **None required.** No `.env` or API keys are needed to run tests, builds, or the local mock platform.

### Fresh-Clone Setup

```bash
git clone https://github.com/Charan25b/yuvaan-game-platform.git
cd yuvaan-game-platform
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Starts Next.js development server with dev presets, Dev State Switcher, QR simulator, and `/dev/design-system`. |
| `npm test` | Runs all 11 Vitest suites (`109` tests) in Node environment. |
| `npm run typecheck` | Runs `tsc --noEmit` across the project. |
| `npm run lint` | Runs ESLint (`eslint .`), including `@/services/*` boundary rules for UI code. |
| `npm run build` | Builds the optimized Next.js production bundle (excludes dev switcher, dev QR simulator, and `/dev/design-system`). |
| `npm run start` | Serves the production build locally (`next start`). |

---

## Development Mode & Presets (Co-Lead Guide)

Development-only testing tools are gated strictly behind `process.env.NODE_ENV === "development"` and require no local data from prior sessions:

1. **Bottom Dev State Switcher (`DevStateSwitcher`)**
   - Automatically appears at the bottom of pages during `npm run dev` (and disappears completely in `npm run build` / `npm run start`).
   - Click **Switch State** to jump across core presets:
     - `Level 0 Explorer`, `Level 3 Active` (default dev hydration state), `Level 3 Zero Credits`, `Level 3 Cap Reached`, `Level 6 Uncapped`, `Empty / Zero-State` (pre-onboarding Team 4 student), `Spotty Connectivity` (simulates network errors for retry testing), and `Logged Out / New User`.
   - Also includes leaderboard/store/ticket/stress presets:
     - `Lower-Ranked Player (#24)`, `Empty Leaderboard`, `Top Contributor (#1 Team 1)`, `Team 4 Explorer (Character D)`, `Empty Stats & Achievements`, `Store: Sufficient Balance & Empty Inventory`, `Store: Insufficient Balance`, `Store: Post-Redemption Inventory`, `Tickets: Multiple Statuses (3 Passes)`, `Events: Empty Lineup Preview`, and `Stress Test: Long Names (~40 chars)`.
   - Provides a **Motion: Full / Reduced** toggle and a **UI Specimen** link (`/dev/design-system`, which returns a `404` in production builds).

2. **Provisioned Student Accounts for Testing `/auth` & `/onboarding`**
   Login requires a provisioned `@iiitg.ac.in` email (4+ char mock credential on login, 6+ char matching credentials on register):
   - **Team 1 (`kaelen` / `Character A` → `ember-forge`)**: `student@iiitg.ac.in`, `player18@iiitg.ac.in`, `team1@iiitg.ac.in`
   - **Team 2 (`lyra` / `Character B` → `astral-weave`)**: `novice@iiitg.ac.in`, `explorer@iiitg.ac.in`, `team2@iiitg.ac.in`
   - **Team 3 (`vorn` / `Character C` → `verdant-pact`)**: `spark@iiitg.ac.in`, `runner@iiitg.ac.in`, `team3@iiitg.ac.in`
   - **Team 4 (`nyx` / `Character D` → `cobalt-crest`)**: `scout@iiitg.ac.in`, `rookie@iiitg.ac.in`, `fresh_cadet@iiitg.ac.in`, `team4@iiitg.ac.in`

   Students **cannot** choose or change their character or Team during or after onboarding; Team membership is derived 1-to-1 from the organizer-assigned character.

3. **Mock QR & Gameplay Helpers (`NODE_ENV === "development"`)**
   - Inside the QR Scanner Modal, **Mock QR Outcomes** (`QrSimControls`) lets you simulate unlocking Levels `1`–`6`, already-unlocked QRs, ticket reference QRs (`YVN27-FIN-8951`), permission denied, and scan errors (`SCAN-ERR`). Manual entry accepts `YUVAAN-LVL-0`..`YUVAAN-LVL-5` and `YVN27-(FIN|NGA|EVT)-<4 digits>` (max `14` chars).
   - Inside `/play/[gameId]`, use `MockSandboxAdapter` controls to update score, pause/mute, complete runs, or trigger runtime errors; append `?simulateInitHang=1` in dev to test timeout failure recovery.

---

## Architecture Map

- **App Router Pages** — `src/app/`
  - `(platform)/`: `/` Home, `/arena`, `/levels`, `/leaderboards`, `/factions`, `/profile`, `/players/[playerId]`, `/store`, `/events`, `/events/[eventId]`, `/tickets`, `/tickets/[ticketId]`, `/rules`
  - `(auth)/`: `/auth`, `/onboarding`
  - `play/[gameId]/`: Chromeless gameplay shell
  - `dev/design-system/`: Dev-only UI specimen (`notFound()` in production)
- **UI Components** — `src/components/` (`home/`, `games/`, `play/`, `economy/`, `leaderboards/`, `factions/`, `levels/`, `profile/`, `store/`, `events/`, `rules/`, `auth/`, `onboarding/`, `layout/`, `dev/`, `ui/`)
- **Service Boundary** — `src/services/` (`authService.ts`, `gamesService.ts`, `leaderboardService.ts`, `sessionService.ts`, `storeService.ts`, `eventsService.ts`, `profileService.ts`, `platformInfoService.ts`). ESLint (`eslint.config.mjs`) enforces that pages/components import via `@/services/*` rather than reaching into mock fixtures or `mockClient.ts` directly.
- **Character ↔ Team Bijection** — `src/mock-data/characterTeamMapping.ts` (enforces the 4-character to 4-Team 1-to-1 mapping and rejects missing, unknown, duplicate, or contradictory assignments)
- **Scoring & Economy Engine** — `src/mock-data/scoringEngine.ts`, `src/mock-data/fixtures/scoring.fixture.ts` (pure integer rational conversions, QR eligibility checks, lifetime level-cap clamping, decorative mode isolation)
- **Attempt Lifecycle & Coordinator** — `src/mock-data/sessionLifecycle.ts`, `src/mock-data/sessionCoordinator.ts`, `src/mock-data/MockSessionContext.tsx`
- **Browser Persistence** — `src/mock-data/sessionPersistence.ts` (versioned schema v1 in `sessionStorage`, per-account namespaces, interrupted `launched` attempt recovery as `abandoned`, PII stripping)
- **Mock Fixtures & Client** — `src/mock-data/fixtures/*.fixture.ts`, `src/mock-data/mockClient.ts`
- **Mini-Game Integration Shell** — `src/games/registry.ts`, `src/games/StageRenderer.tsx`, `src/games/mock-sandbox/MockSandboxAdapter.tsx`
- **Styling & Design Tokens** — `src/styles/tokens.css`, `src/styles/globals.css`, `src/styles/animations.css`
- **Tests** — `vitest.config.mts`, `src/**/*.test.ts`

---

## Current Limitations

- **Mock Auth & Persistence:** Accounts live in `src/mock-data/fixtures/auth.fixture.ts`, and session changes persist only in the current browser tab's `sessionStorage`. Reloading in production starts as a clean guest unless a same-tab session exists in `sessionStorage`.
- **Mock Mini-Games:** `src/games/registry.ts` currently routes all three slugs (`tower-stack`, `quick-tap`, `sky-dash`) to `MockSandboxAdapter`. Final standalone games must be connected behind the `GameStageProps` / `GameAdapterSpec` contract when ready.
- **Client-Only Scoring, QR & Store:** Point settlement, campus QR level unlocks, Store redemptions, and event ticket generation run locally in TypeScript (`mockClient.ts` / `scoringEngine.ts`) without server-side validation or fraud protection.
- **Provisional Copy / Open Decisions:** Level 1–5 cap values, scoring conversion ratios, physical QR poster coordinates, tie-breaker rules, and finale qualification mechanics remain illustrative (`[OPEN DECISION]`).
