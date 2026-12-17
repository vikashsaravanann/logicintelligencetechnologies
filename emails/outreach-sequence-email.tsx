import * as React from "react";
import { Section } from "@react-email/components";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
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
      template="A"
      brandLogo="lit"
      design="campaign"
      preview={subject || "Message from Logic Intelligence Technologies"}
      eyebrow="Logic Intelligence Technologies · Brief"
      heroTitle={subject || "Engineering systems tailored for your team."}
      photoOverlayCtaLabel="BOOK ₹49 CONSULTATION"
      photoOverlayCtaHref={`${EMAIL.siteUrl}/book-consultation`}
    >
      <EmailHeader />
      <EmailContent>
        <Section
          style={{
            color: EMAIL.colors.text,
            fontSize: "14px",
            lineHeight: "23px",
            fontFamily: EMAIL.fontSans,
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
