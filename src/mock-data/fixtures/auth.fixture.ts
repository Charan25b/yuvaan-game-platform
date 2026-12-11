/**
 * Illustrative mock authentication configuration.
 * Exact approved college email domains and final verification methods remain [OPEN DECISION].
 */
export const MOCK_AUTH_CONFIG = {
  approvedDomains: ["iiitg.ac.in"],
  emailPlaceholder: "student@iiitg.ac.in",
  domainHint: "Accepts @iiitg.ac.in in preview (final domains [OPEN DECISION]).",
  authMethodNote: "Mock login — final verification method is configurable.",
  demoReturningEmail: "player18@iiitg.ac.in",
} as const;
