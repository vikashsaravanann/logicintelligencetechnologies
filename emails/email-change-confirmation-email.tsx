import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface EmailChangeConfirmationEmailProps {
  recipientName?: string;
  newEmail?: string;
  confirmUrl?: string;
}

export default function EmailChangeConfirmationEmail({
  recipientName = "Vikash",
  newEmail = "member@company.com",
  confirmUrl = `${EMAIL.siteUrl}/settings#account`,
}: EmailChangeConfirmationEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="security"
      preview={`Confirm your Logic account email update to ${newEmail}.`}
      eyebrow="Security"
      title="Please confirm your new email address"
      facts={[
        { label: "New Address", value: newEmail },
        { label: "Valid For", value: "60 minutes" },
      ]}
      note="We inform both your old and your new address about this change."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Someone asked to change the email address of your account to <strong>{newEmail}</strong>. If this was you, please confirm it.</EmailBody>
        <EmailNotice variant="warning" title="Was this not you?">Do not confirm it. Please look at your sign-ins in Settings and change your password.</EmailNotice>
        <EmailButton href={confirmUrl}>Confirm New Address</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
