"use client";

import { useState } from "react";
import { CreditPips } from "@/components/economy/CreditPips";
import { LevelSeal } from "@/components/economy/LevelSeal";
import { ScoreChip } from "@/components/economy/ScoreChip";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import {
  Icon,
  type IconName,
  OfficialPointsMark,
  RedeemableCoinMark,
  ShowcaseStarMark,
} from "@/components/ui/Icons";
import { ProgressMeter } from "@/components/ui/ProgressMeter";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import styles from "./DesignSystemPreviewView.module.css";

interface ColorSwatch {
  name: string;
  token: string;
  bgCss: string;
  fgCss: string;
  hexNote: string;
  ratio: string;
  role: string;
}

const SWATCHES: readonly ColorSwatch[] = [
  {
    name: "Paper",
    token: "--surface-page",
    bgCss: "var(--surface-page)",
    fgCss: "var(--text-primary)",
    hexNote: "#F8F7F2",
    ratio: "14.47:1 ink",
    role: "Primary page ground",
  },
  {
    name: "Card White",
    token: "--surface-card",
    bgCss: "var(--surface-card)",
    fgCss: "var(--text-primary)",
    hexNote: "#FFFFFF",
    ratio: "15.52:1 ink",
    role: "Comic panel surface",
  },
  {
    name: "Stone",
    token: "--surface-stone",
    bgCss: "var(--surface-stone)",
    fgCss: "var(--text-primary)",
    hexNote: "#E8E6DF",
    ratio: "12.43:1 ink",
    role: "Neutral warning / inset",
  },
  {
    name: "Ink",
    token: "--border-ink",
    bgCss: "var(--border-ink)",
    fgCss: "var(--surface-card)",
    hexNote: "#242424",
    ratio: "15.52:1 on white",
    role: "Headings, outlines, shadows",
  },
  {
    name: "Signal Violet",
    token: "--action-primary",
    bgCss: "var(--action-primary)",
    fgCss: "var(--action-on-primary)",
    hexNote: "#5B3FD6",
    ratio: "6.72:1 white",
    role: "Primary CTA, nav active, focus",
  },
  {
    name: "Violet Tint",
    token: "--selected-bg",
    bgCss: "var(--selected-bg)",
    fgCss: "var(--action-text)",
    hexNote: "#E7E1FA",
    ratio: "7.27:1 deep text",
    role: "Selected tab, highlight row",
  },
  {
    name: "Official Gold",
    token: "--score-official",
    bgCss: "var(--score-official)",
    fgCss: "var(--text-primary)",
    hexNote: "#E9CB63",
    ratio: "9.75:1 ink",
    role: "Official Points & #1 only",
  },
  {
    name: "Redeemable Cyan",
    token: "--score-redeemable",
    bgCss: "var(--score-redeemable)",
    fgCss: "var(--text-primary)",
    hexNote: "#83C8D5",
    ratio: "8.27:1 ink",
    role: "Redeemable Points & Store only",
  },
  {
    name: "QR Coral",
    token: "--state-qr-ready",
    bgCss: "var(--state-qr-ready)",
    fgCss: "var(--action-on-primary)",
    hexNote: "#C23829",
    ratio: "5.40:1 white",
    role: "QR ready state & scanner CTA",
  },
  {
    name: "Success",
    token: "--state-success",
    bgCss: "var(--state-success)",
    fgCss: "var(--action-on-primary)",
    hexNote: "#276B45",
    ratio: "6.41:1 white",
    role: "Cleared level / unlocked",
  },
  {
    name: "Error",
    token: "--state-error",
    bgCss: "var(--state-error)",
    fgCss: "var(--action-on-primary)",
    hexNote: "#B3261E",
    ratio: "6.54:1 white",
    role: "Validation / destructive CTA",
  },
  {
    name: "Ember / Astral / Olive / Cobalt",
    token: "--identity-1..4",
    bgCss: "var(--identity-1)",
    fgCss: "var(--text-primary)",
    hexNote: "Tangerine / Magenta / Olive / Sky",
    ratio: ">=5.17:1 / >=6.85:1",
    role: "Team crest & identity stripes",
  },
];

const ALL_ICONS: readonly IconName[] = [
  "home",
  "arena",
  "quest",
  "ranks",
  "team",
  "user",
  "bell",
  "qr",
  "camera-switch",
  "close",
  "search",
  "settings",
  "check",
  "success",
  "error",
  "alert",
  "calendar",
  "ticket",
  "rules",
  "store",
  "arrow-right",
  "arrow-left",
  "volume-on",
  "volume-off",
  "pause",
  "play",
  "eye",
  "eye-off",
  "official",
  "redeemable",
  "showcase",
];

/**
 * Development-only specimen sheet for the Yuvaan 2027 Phase 3.16C visual system.
 */
export function DesignSystemPreviewView() {
  const [activeTab, setActiveTab] = useState<"official" | "store" | "quests">(
    "official"
  );
  const [selectedChoice, setSelectedChoice] = useState<"quest" | "arena">(
    "quest"
  );
  const [sampleInput, setSampleInput] = useState("YUVAAN-LV4");
  const [errorInput, setErrorInput] = useState("INVALID-QR-TOKEN-TOO-LONG");

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>
            Development Specimen · Excluded From Production Builds
          </p>
          <h1 className={styles.title}>Yuvaan 2027 Design System</h1>
          <p className={styles.subtitle}>
            Playful Minimalism × Modern Editorial Gaming UI: restrained palette,
            Signal Violet interaction hierarchy, strict Official vs Redeemable vs
            Showcase vs Credit encoding, and crisp custom inline SVGs.
          </p>
        </div>
        <ButtonLink
          href="/"
          variant="secondary"
          size="sm"
          trailingIcon={<Icon name="arrow-right" size={16} />}
        >
          Back to Platform
        </ButtonLink>
      </header>

      <section className={styles.section} aria-labelledby="ds-palette">
        <div className={styles.sectionHead}>
          <h2 id="ds-palette" className={styles.sectionTitle}>
            1. Palette &amp; Verified Contrast
          </h2>
          <span className={styles.sectionNote}>
            WCAG AA (&gt;= 4.5:1 text / &gt;= 3:1 boundaries)
          </span>
        </div>
        <div className={styles.swatchGrid}>
          {SWATCHES.map((swatch) => (
            <div key={swatch.token} className={styles.swatchCard}>
              <div
                className={styles.swatchBlock}
                style={{ backgroundColor: swatch.bgCss, color: swatch.fgCss }}
              >
                <span>{swatch.hexNote}</span>
                <span>{swatch.ratio}</span>
              </div>
              <div className={styles.swatchMeta}>
                <span className={styles.swatchName}>{swatch.name}</span>
                <span className={styles.swatchToken}>{swatch.token}</span>
                <span className={styles.swatchRole}>{swatch.role}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="ds-typography">
        <div className={styles.sectionHead}>
          <h2 id="ds-typography" className={styles.sectionTitle}>
            2. Typography &amp; Tabular Numerals
          </h2>
          <span className={styles.sectionNote}>
            Bricolage Grotesque · IBM Plex Sans · JetBrains Mono
          </span>
        </div>
        <ComicPanelCard>
          <div className={styles.typeGrid}>
            <div className={styles.typeStack}>
              <div className={styles.typeDisplayH1}>Campus Quest Ready</div>
              <div className={styles.typeDisplayH2}>
                Editorial Display Subheading
              </div>
              <p className={styles.typeBodySample}>
                Body copy uses IBM Plex Sans for crisp readability across mobile
                screens and rules manuals without eye fatigue.
              </p>
              <div>
                <span className={styles.typeMonoSample}>
                  REF: YVN-LVL03-QUEST · CAP: 5,000
                </span>
              </div>
            </div>
            <div className={styles.numeralTable}>
              <div className={`${styles.numeralRow} tabular-nums`}>
                <span>Rank #01</span>
                <span>12,480</span>
              </div>
              <div className={`${styles.numeralRow} tnum`}>
                <span>Rank #02</span>
                <span>11,111</span>
              </div>
              <div className={`${styles.numeralRow} tnum`}>
                <span>Rank #03</span>
                <span>08,888</span>
              </div>
            </div>
          </div>
        </ComicPanelCard>
      </section>

      <section className={styles.section} aria-labelledby="ds-buttons">
        <div className={styles.sectionHead}>
          <h2 id="ds-buttons" className={styles.sectionTitle}>
            3. Buttons &amp; Interactive States
          </h2>
          <span className={styles.sectionNote}>
            min-height 44px touch targets · hairline borders · tactile elevation
          </span>
        </div>
        <ComicPanelCard>
          <div className={styles.buttonRows}>
            <div className={styles.flexWrap}>
              <Button
                variant="primary"
                trailingIcon={<Icon name="arrow-right" size={16} />}
              >
                Primary Signal Violet
              </Button>
              <Button variant="secondary">Secondary Ink Panel</Button>
              <Button variant="quiet">Quiet Text Action</Button>
              <Button variant="destructive">Destructive Forfeit</Button>
            </div>
            <div className={styles.flexWrap}>
              <Button
                variant="coral"
                trailingIcon={<Icon name="qr" size={16} />}
              >
                Scan Campus QR
              </Button>
              <Button variant="official">Official Filter</Button>
              <Button variant="redeemable">Store Reward</Button>
              <Button variant="ghost">Subtle Surface</Button>
            </div>
            <div className={styles.flexWrap}>
              <Button variant="primary" size="sm">
                Small Control
              </Button>
              <Button variant="primary" size="lg">
                Large Hero CTA
              </Button>
              <Button variant="primary" isLoading>
                Submitting
              </Button>
              <Button variant="secondary" disabled>
                Disabled State
              </Button>
            </div>
          </div>
        </ComicPanelCard>
      </section>

      <section className={styles.section} aria-labelledby="ds-icons">
        <div className={styles.sectionHead}>
          <h2 id="ds-icons" className={styles.sectionTitle}>
            4. Functional Icons &amp; Yuvaan Symbols
          </h2>
          <span className={styles.sectionNote}>
            Unified 24x24 geometric grid · 2px stroke · round caps/joins
          </span>
        </div>
        <div className={styles.marksRow}>
          <div className={styles.markCard}>
            <OfficialPointsMark
              size={32}
              className={styles.markIconOfficial}
            />
            <div>
              <div className={styles.markTitle}>Official Points Mark</div>
              <div className={styles.markMeta}>Hex crest + chevron</div>
            </div>
          </div>
          <div className={styles.markCard}>
            <RedeemableCoinMark
              size={32}
              className={styles.markIconRedeemable}
            />
            <div>
              <div className={styles.markTitle}>Redeemable Coin Mark</div>
              <div className={styles.markMeta}>Circular coin + Y notch</div>
            </div>
          </div>
          <div className={styles.markCard}>
            <ShowcaseStarMark size={32} className={styles.markIconShowcase} />
            <div>
              <div className={styles.markTitle}>Showcase Star Mark</div>
              <div className={styles.markMeta}>Neutral 4-point decorative</div>
            </div>
          </div>
        </div>

        <ComicPanelCard>
          <div className={styles.iconGrid}>
            {ALL_ICONS.map((iconName) => (
              <div key={iconName} className={styles.iconTile}>
                <Icon name={iconName} size={24} />
                <span className={styles.iconLabel}>{iconName}</span>
              </div>
            ))}
          </div>
        </ComicPanelCard>
      </section>

      <section className={styles.section} aria-labelledby="ds-economy">
        <div className={styles.sectionHead}>
          <h2 id="ds-economy" className={styles.sectionTitle}>
            5. Score Chips, Credits &amp; Chamfered Level Seals
          </h2>
          <span className={styles.sectionNote}>
            4 distinct visual silhouettes readable even in grayscale
          </span>
        </div>

        <div className={styles.chipsGrid}>
          <ScoreChip
            variant="official"
            label="Official Competition Points"
            value="4,250"
            sublabel="Rank #4 overall · QR gated"
          />
          <ScoreChip
            variant="redeemable"
            label="Redeemable Game Points"
            value="1,640"
            sublabel="Spendable in Store"
          />
          <ScoreChip
            variant="showcase"
            label="Showcase Score"
            value="3,100"
            sublabel="Decorative practice mode"
          />
          <ScoreChip
            variant="credits"
            label="Game Credits"
            value="3"
            creditCount={3}
            sublabel="3 credited runs remaining"
          />
        </div>

        <ComicPanelCard>
          <div className={styles.sealsRow}>
            <div className={styles.sealItem}>
              <LevelSeal level={1} state="unlocked" size="lg" />
              <span className={styles.sealCaption}>Unlocked</span>
            </div>
            <div className={styles.sealItem}>
              <LevelSeal level={3} state="current" size="lg" />
              <span className={styles.sealCaption}>Current (Violet)</span>
            </div>
            <div className={styles.sealItem}>
              <LevelSeal level={4} state="qr-ready" size="lg" />
              <span className={styles.sealCaption}>QR-Ready (Coral)</span>
            </div>
            <div className={styles.sealItem}>
              <LevelSeal level={5} state="locked" size="lg" />
              <span className={styles.sealCaption}>Locked</span>
            </div>
            <div className={styles.sealItem}>
              <CreditPips count={4} size="md" caption="4 / 5 pips" />
              <span className={styles.sealCaption}>Credit Pips</span>
            </div>
          </div>
        </ComicPanelCard>

        <ComicPanelCard>
          <div className={styles.metersStack}>
            <div>
              <div className={styles.meterLabel}>
                <span>Official Cap Meter (Halftone)</span>
                <span className="tabular-nums">4,250 / 5,000 (85%)</span>
              </div>
              <ProgressMeter
                value={4250}
                max={5000}
                tone="official"
                label="Official score cap 85%"
              />
            </div>
            <div>
              <div className={styles.meterLabel}>
                <span>Store Threshold Meter</span>
                <span className="tabular-nums">600 / 1,000 (60%)</span>
              </div>
              <ProgressMeter
                value={600}
                max={1000}
                tone="redeemable"
                label="Redeemable target 60%"
              />
            </div>
            <div>
              <div className={styles.meterLabel}>
                <span>Quest Completion (Cap Reached)</span>
                <span className="tabular-nums">100%</span>
              </div>
              <ProgressMeter
                value={100}
                max={100}
                tone="primary"
                label="Cap reached"
              />
            </div>
          </div>
        </ComicPanelCard>
      </section>

      <section className={styles.section} aria-labelledby="ds-badges">
        <div className={styles.sectionHead}>
          <h2 id="ds-badges" className={styles.sectionTitle}>
            6. Badges &amp; Panel Framing
          </h2>
          <span className={styles.sectionNote}>
            Neutral Stone+Ink warning tags never compete with Official Gold
          </span>
        </div>

        <ComicPanelCard>
          <div className={styles.flexWrap}>
            <BadgePill tone="default">Default Tag</BadgePill>
            <BadgePill tone="info">Featured / Owner Only</BadgePill>
            <BadgePill tone="official">Official Points</BadgePill>
            <BadgePill tone="redeemable">Redeemable Store</BadgePill>
            <BadgePill tone="decorative">Decorative Run</BadgePill>
            <BadgePill tone="success">Cleared / Verified</BadgePill>
            <BadgePill tone="warning">Neutral Warning Notice</BadgePill>
            <BadgePill tone="qr-ready">QR Ready</BadgePill>
            <BadgePill tone="danger">Unavailable</BadgePill>
          </div>
        </ComicPanelCard>

        <div className={styles.cardsGrid}>
          <ComicPanelCard>
            <h3 className={styles.panelHeading}>Default Panel</h3>
            <p className={styles.panelCopy}>
              Clean crisp 1.5px neutral ink outline on white card surface.
            </p>
          </ComicPanelCard>
          <ComicPanelCard variant="elevated">
            <h3 className={styles.panelHeading}>Grouped Stone Panel</h3>
            <p className={styles.panelCopy}>
              Secondary grouped card using sunken Stone (#E8E6DF) surface and
              clean border framing.
            </p>
          </ComicPanelCard>
          <ComicPanelCard variant="accent" cornerTab="Corner Tab">
            <h3 className={styles.panelHeading}>Editorial Accent Panel</h3>
            <p className={styles.panelCopy}>
              Full 2px ink framing plus crisp flush ink corner tab.
            </p>
          </ComicPanelCard>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="ds-controls">
        <div className={styles.sectionHead}>
          <h2 id="ds-controls" className={styles.sectionTitle}>
            7. Forms, Tabs, Selections &amp; Fallback States
          </h2>
          <span className={styles.sectionNote}>
            Signal Violet focus ring &amp; selection states
          </span>
        </div>

        <ComicPanelCard>
          <div className={styles.controlsGrid}>
            <div className={styles.fieldGroup}>
              <label htmlFor="ds-valid-input" className={styles.fieldLabel}>
                Quest Code Input
              </label>
              <input
                id="ds-valid-input"
                type="text"
                className={styles.input}
                value={sampleInput}
                onChange={(e) => setSampleInput(e.target.value)}
              />

              <label
                htmlFor="ds-error-input"
                className={styles.fieldLabel}
                style={{ marginTop: "0.5rem" }}
              >
                Validation Error Input
              </label>
              <input
                id="ds-error-input"
                type="text"
                className={`${styles.input} ${styles.inputError}`}
                value={errorInput}
                aria-invalid="true"
                onChange={(e) => setErrorInput(e.target.value)}
              />
              <span className={styles.errorMsg}>
                <Icon name="error" size={16} />
                Code exceeds 14-character Yuvaan QR limit.
              </span>
            </div>

            <div className={styles.fieldGroup}>
              <span className={styles.fieldLabel}>Interactive Segment Tabs</span>
              <div className={styles.tabsBar} role="tablist" aria-label="Demo sections">
                {(["official", "store", "quests"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab}
                    onClick={() => setActiveTab(tab)}
                    className={`${styles.tabBtn} ${
                      activeTab === tab ? styles.tabBtnActive : ""
                    }`}
                  >
                    {tab.toUpperCase()}
                  </button>
                ))}
              </div>

              <span className={styles.fieldLabel} style={{ marginTop: "0.5rem" }}>
                Radio Selection Group
              </span>
              <div className={styles.choiceList}>
                {(
                  [
                    ["quest", "Campus Quest Progression (Levels 1-6)"],
                    ["arena", "Arena Mini-Games (Open Access)"],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    key={value}
                    className={`${styles.choiceRow} ${
                      selectedChoice === value ? styles.choiceRowSelected : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="ds-mode"
                      checked={selectedChoice === value}
                      onChange={() => setSelectedChoice(value)}
                      className={styles.choiceInput}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </ComicPanelCard>

        <div className={styles.statesGrid}>
          <div className={styles.stateBox}>
            <span className={styles.fieldLabel}>Loading Skeleton</span>
            <SkeletonBlock height="22px" width="60%" />
            <SkeletonBlock height="16px" width="90%" />
            <SkeletonBlock height="36px" width="100%" />
          </div>
          <div className={`${styles.stateBox} ${styles.emptyDashed}`}>
            <span className={styles.fieldLabel}>Empty State</span>
            <p className={styles.panelCopy}>
              No redeemed tickets in inventory yet. Open Store or Events to earn passes.
            </p>
          </div>
          <div className={`${styles.stateBox} ${styles.errorBox}`}>
            <span className={styles.fieldLabel}>Error Notice</span>
            <p className={styles.errorMsg}>
              <Icon name="alert" size={16} />
              Simulated connection timeout. Retry scan safely.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
