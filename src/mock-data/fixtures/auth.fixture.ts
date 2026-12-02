/**
 * Illustrative mock authentication configuration.
 * Exact approved college email domains and final verification methods remain [OPEN DECISION].
 */
export const MOCK_AUTH_CONFIG = {
  approvedDomains: ["iiitg.ac.in"],
  emailPlaceholder: "student@iiitg.ac.in",
  domainHint:
    "Illustrative mock check accepts @iiitg.ac.in (final approved college domains remain TBD).",
  authMethodNote:
    "Mock preview — final verification method (password, OTP, or SSO) is configurable.",
  demoReturningEmail: "riya.sharma@iiitg.ac.in",
} as const;
