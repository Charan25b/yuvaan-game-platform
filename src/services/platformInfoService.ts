import {
  HOME_LIVE_COMPETITION_BANNER,
  HOME_PLATFORM_STATS,
} from "@/mock-data/fixtures/home.fixture";
import {
  RULES_INTRO,
  RULES_POINT_SYSTEMS,
  RULES_SECTIONS,
  type RulesSectionSpec,
} from "@/mock-data/fixtures/rules.fixture";

export type { RulesSectionSpec };

/**
 * Static & Informational Content Service Boundary (Home highlights & Rules copy).
 */
export function getHomeInformationalContent() {
  return {
    liveBanner: HOME_LIVE_COMPETITION_BANNER,
    platformStats: HOME_PLATFORM_STATS,
  };
}

export function getRulesGuideContent() {
  return {
    intro: RULES_INTRO,
    pointSystems: RULES_POINT_SYSTEMS,
    sections: RULES_SECTIONS,
  };
}
