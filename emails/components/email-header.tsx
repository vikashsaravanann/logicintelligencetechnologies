import * as React from "react";
import type { EmailDesign } from "./email-design";

export interface EmailHeaderProps {
  subBrand?: string;
  design?: EmailDesign;
}

/**
 * Header metadata carrier inside React Email layouts.
 * Rendered visually at the top of TemplateAShell / TemplateBShell via EmailLayout.
 */
export const EmailHeader = (_props: EmailHeaderProps) => {
  void _props;
  return null;
};

export default EmailHeader;
