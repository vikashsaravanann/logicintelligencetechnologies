/** The email that the Compose page sends: the company design around the letter. */
import * as React from "react";
import { COMPANY } from "@/config/company";
import { EmailContent, bodyStyle } from "../../../emails/components/email-content";
import { EmailFooter } from "../../../emails/components/email-footer";
import { EmailLayout } from "../../../emails/components/email-layout";
import { EMAIL } from "../../../emails/components/email-styles";
import { composeText, sanitizeComposeHtml, type ComposeStyles } from "./compose-html";
import { COMPOSE_DESIGNS, type ComposeDesign } from "./compose-shared";

const { colors } = EMAIL;
const STYLES: ComposeStyles = {
  p: "margin:0",
  h2: `margin:4px 0 8px 0;font-family:${EMAIL.titleFont};font-size:20px;line-height:27px;font-weight:400;color:${colors.strong}`,
  ul: "margin:8px 0;padding-left:22px",
  ol: "margin:8px 0;padding-left:22px",
  li: "margin:0 0 4px 0",
  a: `color:${colors.strong};text-decoration:underline`,
};

export interface ComposeLetter {
  subject: string;
  html: string;
  design: ComposeDesign;
  signature: boolean;
}

export function ComposeEmail({ subject, html, design, signature }: ComposeLetter) {
  const letter = sanitizeComposeHtml(html, STYLES);
  const chosen = COMPOSE_DESIGNS.find((d) => d.key === design) ?? COMPOSE_DESIGNS[2];
  return (
    <EmailLayout brandLogo="lit" design={chosen.design} eyebrow="Message" preview={composeText(letter).slice(0, 120)} title={subject}>
      <EmailContent>
        <div style={{ ...bodyStyle, margin: 0 }} dangerouslySetInnerHTML={{ __html: letter }} />
        {signature ? (
          <div style={{ ...bodyStyle, margin: "20px 0 0 0" }}>
            Warm regards,
            <br />
            <strong>{COMPANY.founder.name}</strong>
            <br />
            {COMPANY.founder.title}, {COMPANY.nameOnOneLine}
            <br />
            {COMPANY.phone}
          </div>
        ) : null}
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
