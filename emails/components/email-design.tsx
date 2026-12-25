/** What an email is about. The label stands above the title when a template gives none of its own. */
export const EMAIL_DESIGNS = {
  verification: "Verification",
  welcome: "Welcome",
  onboarding: "Onboarding",
  campaign: "News",
  workspace: "Workspace",
  milestone: "Project",
  payment: "Payment",
  support: "Support",
  maintenance: "Maintenance",
  documents: "Documents",
  security: "Security",
  notification: "Notice",
  transactional: "Notice",
} as const;

export type EmailDesign = keyof typeof EMAIL_DESIGNS;
/** Whose logo stands at the top: the company's, or that of Logic Super Intelligence. */
export type EmailBrandLogo = "lit" | "logic-si";
