# Yuvaan 2027 Game Platform — Mock Entity Display Name Mapping

Reference mapping created during the placeholder naming cleanup on branch `phase-3.16-visual-upgrade`. All stable entity IDs, routes, asset paths, handles, QR payloads (`YUVAAN-LVL-1`..`YUVAAN-LVL-6`), and ticket reference formats (`YVN27-*`) were preserved unchanged.

---

## 1. Teams (`src/mock-data/fixtures/factions.fixture.ts`)

| Entity Type | Stable ID | Previous Display Name | New Display Name |
|---|---|---|---|
| Team | `ember-forge` | Ember Forge (Team Ember Forge) | Team 1 |
| Team | `astral-weave` | Astral Weave (Team Astral Weave) | Team 2 |
| Team | `verdant-pact` | Verdant Pact (Team Verdant Pact) | Team 3 |

*Retained:* `Team Pending` for unassigned players (`factionId: null`).

---

## 2. Characters (`src/mock-data/fixtures/onboarding.fixture.ts`)

| Entity Type | Stable ID | Previous Display Name | New Display Name |
|---|---|---|---|
| Character | `kaelen` | Kaelen, Gate Runner | Character A |
| Character | `lyra` | Lyra, Rune Weaver | Character B |
| Character | `vorn` | Vorn, Citadel Guard | Character C |
| Character | `nyx` | Nyx, Rift Scout | Character D |

---

## 3. Avatars (`src/mock-data/fixtures/onboarding.fixture.ts`)

| Entity Type | Stable ID | Previous Display Name | New Display Name |
|---|---|---|---|
| Avatar | `vanguard` | Vanguard | Avatar 1 |
| Avatar | `ranger` | Ranger | Avatar 2 |
| Avatar | `scholar` | Scholar | Avatar 3 |
| Avatar | `sentinel` | Sentinel | Avatar 4 |

---

## 4. Quest Levels (`src/mock-data/fixtures/levels.fixture.ts`)

| Entity Type | Stable ID | Previous Display Name | New Display Name |
|---|---|---|---|
| Quest Level | `0` | Campus Drifter | Level 0 |
| Quest Level | `1` | Gate Seeker | Level 1 |
| Quest Level | `2` | Rune Runner | Level 2 |
| Quest Level | `3` | Spire Challenger | Level 3 |
| Quest Level | `4` | Chronicle Vanguard | Level 4 |
| Quest Level | `5` | Citadel Warden | Level 5 |
| Quest Level | `6` | Yuvaan Ascendant | Level 6 |

---

## 5. Players (`src/mock-data/fixtures/leaderboard.fixture.ts`, `devPresets.fixture.ts`, `devLeaderboardPresets.fixture.ts`)

| Entity Type | Stable ID (Handle) | Previous Display Name | New Display Name |
|---|---|---|---|
| Player | `stu-901` (`blaze_sovereign`) | Ananya Sen (Mock) | Player 1 |
| Player | `stu-601` (`apex_warden`) | Meera Nair (Mock) | Player 2 |
| Player | `stu-903` (`moss_titan`) | Rohan Das (Mock) | Player 3 |
| Player | `stu-904` (`cinder_lance`) | Ishaan Kulkarni (Mock) | Player 4 |
| Player | `stu-905` (`starlight_mage`) | Tanvi Rao (Mock) | Player 5 |
| Player | `stu-906` (`grove_warden`) | Nikhil Joshi (Mock) | Player 6 |
| Player | `stu-907` (`briar_blade`) | Sanya Kapoor (Mock) | Player 7 |
| Player | `stu-908` (`orbit_seeker`) | Vikram Menon (Mock) | Player 8 |
| Player | `stu-104` (`spark_runner`) | Kabir Verma (Mock) | Player 9 |
| Player | `stu-910` (`forge_archer`) | Priya Bora (Mock) | Player 10 |
| Player | `stu-911` (`comet_drift`) | Aditya Paul (Mock) | Player 11 |
| Player | `stu-912` (`ash_tactician`) | Diya Choudhary (Mock) | Player 12 |
| Player | `stu-913` (`thorn_sage`) | Harsh Patel (Mock) | Player 13 |
| Player | `stu-914` (`nebula_scribe`) | Kriti Kalita (Mock) | Player 14 |
| Player | `stu-915` (`ember_valkyrie`) | Neha Mishra (Mock) | Player 15 |
| Player | `stu-916` (`fern_strider`) | Arjun Sinha (Mock) | Player 16 |
| Player | `stu-917` (`prism_runner`) | Zoya Khan (Mock) | Player 17 |
| Player | `stu-103` (`cipher_knight`) | Riya Sharma (Mock) | Player 18 |
| Player | `stu-919` (`pyre_runner`) | Siddharth Hazarika (Mock) | Player 19 |
| Player | `stu-920` (`lunar_glide`) | Pooja Baruah (Mock) | Player 20 |
| Player | `stu-921` (`spark_mason`) | Kunal Phukan (Mock) | Player 21 |
| Player | `stu-922` (`echo_weaver`) | Mitali Deka (Mock) | Player 22 |
| Player | `stu-923` (`moss_runner`) | Pranav Gogoi (Mock) | Player 23 |
| Player | `stu-204` (`trail_rookie`) | Devansh Roy (Mock) | Player 24 |
| Player (Preset) | `stu-000` (`novice_iiitg`) | Aarav (Mock) | Player 25 |
| Player (Preset) | `stu-001` (`fresh_cadet`) | New Student (Mock) | Player 26 |
| Player (Preset) | `stu-099` (`wandering_fox`) | Aanya Verma (Mock) | Player 27 |
| Player (Preset) | `stu-077` (`quiet_voyager`) | Karan Mehta (Mock) | Player 28 |

*Additional auth fixture email:* `riya.sharma@iiitg.ac.in` -> `player18@iiitg.ac.in`.

---

## 6. Badges (`src/mock-data/fixtures/profile.fixture.ts`)

| Entity Type | Stable ID | Previous Display Name | New Display Name |
|---|---|---|---|
| Badge | `ach-first-run` | Arena Challenger | Badge 1 |
| Badge | `ach-gate-seeker` | Campus Trailblazer | Badge 2 |
| Badge | `ach-team-ally` | Team Contributor | Badge 3 |
| Badge | `ach-spire-tier` | Mid-Quest Strider | Badge 4 |
| Badge | `ach-apex-uncapped` | Ascendant Uncapped | Badge 5 |

---

## 7. Store Items (`src/mock-data/fixtures/store.fixture.ts`, `devLeaderboardPresets.fixture.ts`)

| Entity Type | Stable ID | Previous Display Name | New Display Name |
|---|---|---|---|
| Merch Item | `merch-astral-hoodie` | Astral Hoodie — Yuvaan 2027 Edition | Merch Item 1 |
| Merch Item | `merch-ember-pin` | Ember Forge Enamel Crest Pin | Merch Item 2 |
| Sponsor Reward | `sponsor-drink-pass` (`inv-seed-sponsor-drink`) | Nebula Roasters Campus Drink Pass | Sponsor Reward 1 |
| Sponsor Reward | `sponsor-gear-perk` | Partner Gaming Peripherals 20% Perk | Sponsor Reward 2 |
| Coupon | `coupon-merch-150` (`inv-seed-merch-coupon`, `inv-dev-merch-coupon`) | Yuvaan Merch Stall ₹150 Off Coupon | Coupon 1 |
| Coupon | `coupon-food-combo` | Fest Food Court Combo Coupon | Coupon 2 |
| Event Ticket | `ticket-finale-showcase` (`inv-dev-ticket-showcase`, `inv-dev-ticket-pending`) | Comic-Con Finale Showcase Pass | Ticket 1 |
| Event Ticket | `ticket-night-arena` (`inv-dev-ticket-checked`) | Night Arena Pro-Show Priority Entry | Ticket 2 |
| Event Ticket (Multi-Ticket Variant) | `inv-dev-ticket-guest-vip` (linked `rewardId: ticket-finale-showcase`) | Comic-Con Finale Showcase Pass — Balcony Block | Ticket 3 |

---

## 8. Events (`src/mock-data/fixtures/events.fixture.ts`)

| Entity Type | Stable ID | Previous Display Name | New Display Name |
|---|---|---|---|
| Event | `evt-finale-showcase` | Comic-Con Finale Showcase & Arena Finals | Event 1 |
| Event | `evt-night-arena` | Night Arena Pro-Show & Cosplay Parade | Event 2 |
| Event | `evt-arcade-qualifiers` | Campus Arcade Sprint Live Window | Event 3 |
| Event | `evt-design-jam` | Character Lore & Indie Game Design Jam | Event 4 |

---

## 9. Deliberately Retained Names & Dev-Only Long-Name Stress Fixture

- **Retained game titles (`games.fixture.ts`):** `Citadel Stack`, `Rune Pulse`, and `Skyline Glide` remain unchanged as actual mini-game names alongside ordinary navigation labels and core domain terms (`Official Competition Points`, `Redeemable Game Points`, `Game Credits`, `QR Scanner`).
- **Development-only ~40-character stress test (`devLeaderboardPresets.fixture.ts`, key `long-name-stress-test`):**
  - Player `stu-999` (`stress_test_40ch`): `Player 99 Extended Championship Showcase` (40 chars)
  - Team: `Team 1 Extended Endurance Showcase Squad` (40 chars)
  - Character: `Character A Extended Prototype Identity` (39 chars)
  - Level title: `Level 3 Extended Cap Verification Bench` (39 chars)
  - Strictly development-only via `DevStateSwitcher` (excluded from production builds and normal player-facing presets).
