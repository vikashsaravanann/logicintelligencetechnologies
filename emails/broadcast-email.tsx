import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import {
  EmailContent,
  EmailGreeting,
  EmailTitle,
  EmailBody,
  EmailMuted,
  TemplateAHighlightCard,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

interface BroadcastEmailProps {
  fullName?: string;
  subjectLine?: string;
  messageBody?: string;
}

/** Admin-composed transactional message (not bulk marketing automation). */
export const BroadcastEmail = ({
  fullName,
  subjectLine,
  messageBody,
}: BroadcastEmailProps) => {
  const body = (messageBody || "").slice(0, 8000);
  const title = (subjectLine || "Message from Logic Intelligence Technologies").slice(0, 200);
  return (
    <EmailLayout
      template="A"
      brandLogo="logic-si"
      design="transactional"
      preview={title}
      eyebrow="Platform Dispatch · Logic Super Intelligence"
      heroTitle={title}
      photoOverlayTitle="Explore Logic SI"
      photoOverlaySubtitle="Opus 0.1 · Cadence 0.1 · Symphony 0.1"
      photoOverlayCopy="Open your Logic Super Intelligence workspace anytime across Web, Desktop & Mobile."
      photoOverlayCtaLabel="OPEN LOGIC SI"
      photoOverlayCtaHref={`${EMAIL.siteUrl}/logic`}
    >
      <EmailHeader />
      <EmailContent>
        <EmailGreeting name={fullName} />
        <TemplateAHighlightCard cardTitle="Announcement">
          <EmailBody>
            {body.split("\n").map((line, i) => (
              <React.Fragment key={i}>
                {line}
                <br />
              </React.Fragment>
            ))}
          </EmailBody>
        </TemplateAHighlightCard>
        <EmailMuted center>— Logic Intelligence Technologies</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
};

export default BroadcastEmail;
