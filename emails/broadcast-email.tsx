import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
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
      brandLogo="logic-si"
      design="transactional"
      preview={title}
      eyebrow="News"
      title={title}
      action={{ label: "Open Logic Super Intelligence", href: `${EMAIL.siteUrl}/logic` }}
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        
          <EmailBody>
            {body.split("\n").map((line, i) => (
              <React.Fragment key={i}>
                {line}
                <br />
              </React.Fragment>
            ))}
          </EmailBody>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
};

export default BroadcastEmail;
