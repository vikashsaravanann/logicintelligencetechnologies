import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailContent, EmailBody } from "./components/email-content";

export interface AdminGenericEmailProps {
  message: string;
}

export default function AdminGenericEmail({ message }: AdminGenericEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="notification"
      preview="Message from Logic Intelligence Technologies"
      eyebrow="Notice"
      title="A message from Logic Intelligence Technologies"
      action={{ label: "Open the Admin Area", href: "https://www.logicintelligencetechnologies.in/admin" }}
    >
      <EmailContent>
        <EmailBody>
          {message.split("\n").map((line, i) => (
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
}
