import * as React from "react";
import type { EmailBrandLogo, EmailTemplateKind } from "@/lib/email/components/WebsiteEmailFooter";

export const EMAIL_DESIGNS = {
  verification: { art: "verification", full: false, defaultTemplate: "B" as EmailTemplateKind },
  welcome: { art: "welcome", full: true, defaultTemplate: "A" as EmailTemplateKind },
  onboarding: { art: "onboarding", full: true, defaultTemplate: "A" as EmailTemplateKind },
  campaign: { art: "campaign", full: true, defaultTemplate: "A" as EmailTemplateKind },
  workspace: { art: "workspace", full: false, defaultTemplate: "A" as EmailTemplateKind },
  milestone: { art: "milestone", full: false, defaultTemplate: "A" as EmailTemplateKind },
  payment: { art: "payment", full: false, defaultTemplate: "B" as EmailTemplateKind },
  support: { art: "support", full: false, defaultTemplate: "A" as EmailTemplateKind },
  maintenance: { art: "maintenance", full: false, defaultTemplate: "A" as EmailTemplateKind },
  documents: { art: "milestone", full: false, defaultTemplate: "B" as EmailTemplateKind },
  security: { art: "verification", full: false, defaultTemplate: "B" as EmailTemplateKind },
  notification: { art: "workspace", full: false, defaultTemplate: "A" as EmailTemplateKind },
  transactional: { art: "support", full: false, defaultTemplate: "B" as EmailTemplateKind },
} as const;

export type EmailDesign = keyof typeof EMAIL_DESIGNS;

export interface EmailTemplateState {
  template: EmailTemplateKind;
  brandLogo: EmailBrandLogo;
}

const DEFAULT_STATE: EmailTemplateState = {
  template: "A",
  brandLogo: "lit",
};

const templateStack: EmailTemplateState[] = [];

export function useEmailTemplate(): EmailTemplateState {
  return templateStack[templateStack.length - 1] ?? DEFAULT_STATE;
}

export function PushEmailTemplate({ value }: { value: EmailTemplateState }): React.ReactElement | null {
  templateStack.push(value);
  return null;
}

export function PopEmailTemplate(): React.ReactElement | null {
  if (templateStack.length > 0) templateStack.pop();
  return null;
}
