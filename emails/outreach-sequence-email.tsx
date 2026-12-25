import * as React from "react";
import { Section } from "@react-email/components";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailContent, EmailMuted } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

interface Props {
  subject?: string;
  bodyHtml: string;
}

export default function OutreachSequenceEmail({ subject, bodyHtml }: Props) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="campaign"
      preview={subject || "Message from Logic Intelligence Technologies"}
      eyebrow="Logic Intelligence Technologies"
      title={subject || "Engineering systems tailored for your team."}
      action={{ label: "Book a Consultation (₹49)", href: `${EMAIL.siteUrl}/book-consultation` }}
    >
      <EmailContent>
        <Section
          style={{
            color: EMAIL.colors.text,
            fontSize: "14px",
            lineHeight: "23px",
            fontFamily: EMAIL.font,
          }}
        >
          <div dangerouslySetInnerHTML={{ __html: bodyHtml }} />
        </Section>
        <EmailMuted center>
          You received this because you contacted Logic Intelligence Technologies
          or are part of an authorized outreach sequence.
        </EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
