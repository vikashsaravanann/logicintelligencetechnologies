import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface MaintenanceRenewalEmailProps {
  fullName?: string;
  expiryDate?: string;
  renewLink?: string;
}

export default function MaintenanceRenewalEmail({
  fullName = "there",
  expiryDate,
  renewLink,
}: MaintenanceRenewalEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="maintenance"
      preview="Maintenance and support plan renewal"
      eyebrow="Maintenance"
      title="Your maintenance plan ends soon"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>
          Your maintenance and support plan
          {expiryDate ? (
            <>
              {" "}
              ends on <strong>{expiryDate}</strong>
            </>
          ) : (
            " is due for renewal"
          )}
          . Renew it to keep your support and your updates.
        </EmailBody>
        <EmailButton href={renewLink || `${EMAIL.siteUrl}/dashboard`}>
          Renew Plan
        </EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
