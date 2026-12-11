"use client";

import { BadgePill } from "@/components/ui/BadgePill";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { OfficialShieldIcon, RedeemableGemIcon } from "@/components/ui/Icons";
import {
  getRulesGuideContent,
  type RulesSectionSpec,
} from "@/services/platformInfoService";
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
  const {
    intro: rulesIntro,
    pointSystems: rulesPointSystems,
    sections: rulesSections,
  } = getRulesGuideContent();

  return (
    <div className={styles.container}>
      <header className={styles.manualHead}>
        <div>
          <BadgePill tone="info">{rulesIntro.eyebrow}</BadgePill>
        </div>
        <h1 className={styles.title}>{rulesIntro.title}</h1>
        <p className={styles.lead}>{rulesIntro.lead}</p>

        <nav className={styles.toc} aria-label="Rules sections">
          {rulesIntro.quickLinks.map((item) => (
            <a key={item.id} href={`#${item.id}`} className={styles.tocLink}>
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <ComicPanelCard>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-5)" }}>
          <RuleSectionBlock spec={rulesSections.gettingStarted} isFirst />

          <section
            id={rulesPointSystems.sectionId}
            aria-labelledby={`heading-${rulesPointSystems.sectionId}`}
            className={styles.section}
          >
            <div className={styles.sectionHeadingRow}>
              <span className={styles.sectionNum}>{rulesPointSystems.number}</span>
              <h2
                id={`heading-${rulesPointSystems.sectionId}`}
                className={styles.sectionTitle}
              >
                {rulesPointSystems.title}
              </h2>
            </div>
            <p className={styles.summary}>{rulesPointSystems.summary}</p>

            <div className={styles.currencyGrid}>
              {rulesPointSystems.systems.map((sys) => {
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
              <strong>Pending Decision:</strong> {rulesPointSystems.openDecisionNote}
            </p>
          </section>

          <RuleSectionBlock spec={rulesSections.levels} />
          <RuleSectionBlock spec={rulesSections.games} />
          <RuleSectionBlock spec={rulesSections.competition} />
          <RuleSectionBlock spec={rulesSections.store} />
          <RuleSectionBlock spec={rulesSections.events} />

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
