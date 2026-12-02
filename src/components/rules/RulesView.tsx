"use client";

import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { OfficialShieldIcon, RedeemableGemIcon } from "@/components/ui/Icons";
import {
  RULES_INTRO,
  RULES_POINT_SYSTEMS,
  RULES_SECTIONS,
  type RulesSectionSpec,
} from "@/mock-data/fixtures/rules.fixture";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./RulesView.module.css";

function RuleSectionBlock({
  spec,
  isFirst = false,
}: {
  spec: RulesSectionSpec;
  isFirst?: boolean;
}) {
  return (
    <section
      id={spec.id}
      aria-labelledby={`heading-${spec.id}`}
      className={`${styles.section} ${isFirst ? styles.sectionFirst : ""}`.trim()}
    >
      <div className={styles.sectionHeadingRow}>
        <span className={styles.sectionNum}>{spec.number}</span>
        <h2 id={`heading-${spec.id}`} className={styles.sectionTitle}>
          {spec.title}
        </h2>
      </div>
      <p className={styles.summary}>{spec.summary}</p>
      <ul className={styles.bulletList}>
        {spec.bullets.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {spec.openDecisionNote ? (
        <p className={styles.openNote}>
          <strong>Pending Decision:</strong> {spec.openDecisionNote}
        </p>
      ) : null}
    </section>
  );
}

export function RulesView() {
  const { openQrModal } = useMockSession();

  return (
    <div className={styles.container}>
      <header className={styles.manualHead}>
        <div>
          <BadgePill tone="info">{RULES_INTRO.eyebrow}</BadgePill>
        </div>
        <h1 className={styles.title}>{RULES_INTRO.title}</h1>
        <p className={styles.lead}>{RULES_INTRO.lead}</p>

        <nav className={styles.toc} aria-label="Rules sections">
          {RULES_INTRO.quickLinks.map((item) => (
            <a key={item.id} href={`#${item.id}`} className={styles.tocLink}>
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <ComicPanelCard>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-5)" }}>
          <RuleSectionBlock spec={RULES_SECTIONS.quest} isFirst />
          <RuleSectionBlock spec={RULES_SECTIONS.levels} />

          <section
            id={RULES_POINT_SYSTEMS.sectionId}
            aria-labelledby={`heading-${RULES_POINT_SYSTEMS.sectionId}`}
            className={styles.section}
          >
            <div className={styles.sectionHeadingRow}>
              <span className={styles.sectionNum}>{RULES_POINT_SYSTEMS.number}</span>
              <h2
                id={`heading-${RULES_POINT_SYSTEMS.sectionId}`}
                className={styles.sectionTitle}
              >
                {RULES_POINT_SYSTEMS.title}
              </h2>
            </div>
            <p className={styles.summary}>{RULES_POINT_SYSTEMS.summary}</p>

            <div className={styles.currencyGrid}>
              {RULES_POINT_SYSTEMS.systems.map((sys) => {
                const isOfficial = sys.id === "official";
                return (
                  <div
                    key={sys.id}
                    className={`${styles.currencyBlock} ${
                      isOfficial ? styles.currencyOfficial : styles.currencyRedeemable
                    }`}
                  >
                    <div className={styles.currencyHead}>
                      {isOfficial ? (
                        <OfficialShieldIcon className={styles.officialIcon} />
                      ) : (
                        <RedeemableGemIcon className={styles.redeemableIcon} />
                      )}
                      <div>
                        <h3 className={styles.currencyTitle}>{sys.title}</h3>
                        <div className={styles.currencySub}>{sys.subtitle}</div>
                      </div>
                    </div>

                    <ul className={styles.bulletList}>
                      {sys.rules.map((rule) => (
                        <li key={rule}>{rule}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <p className={styles.openNote}>
              <strong>Pending Decision:</strong> {RULES_POINT_SYSTEMS.openDecisionNote}
            </p>
          </section>

          <RuleSectionBlock spec={RULES_SECTIONS.competition} />
          <RuleSectionBlock spec={RULES_SECTIONS.store} />

          <div className={styles.footerActions}>
            <ButtonLink href="/arena" variant="primary">
              Enter Game Arena
            </ButtonLink>
            <Button variant="coral" onClick={openQrModal}>
              Open QR Scanner
            </Button>
            <ButtonLink href="/store" variant="secondary">
              Visit Game Store
            </ButtonLink>
          </div>
        </div>
      </ComicPanelCard>
    </div>
  );
}
