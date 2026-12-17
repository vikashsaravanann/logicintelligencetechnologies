import * as React from "react";
import {
  WebsiteEmailFooter,
  type WebsiteEmailFooterProps,
} from "@/lib/email/components/WebsiteEmailFooter";

export type EmailFooterProps = Omit<WebsiteEmailFooterProps, "template">;

/** Standalone fallback wrapper; when inside <EmailLayout>, rendered via TemplateA/TemplateB shell. */
export const EmailFooter = (props: EmailFooterProps) => {
  return <WebsiteEmailFooter {...props} />;
};

export default EmailFooter;
