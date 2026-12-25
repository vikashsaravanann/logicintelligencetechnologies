import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface NewDeviceSigninEmailProps {
  recipientName?: string;
  deviceLabel?: string;
  locationLabel?: string;
  signedInAt?: string;
}

export default function NewDeviceSigninEmail({
  recipientName = "Vikash",
  deviceLabel = "macOS · Chrome / Logic Desktop",
  locationLabel = "Coimbatore, IN",
  signedInAt = "Just now (IST)",
}: NewDeviceSigninEmailProps) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="security"
      preview={`Security alert: New sign-in on ${deviceLabel}.`}
      eyebrow="Security"
      title="New sign-in from another device"
      facts={[
        { label: "Device", value: deviceLabel },
        { label: "Location", value: locationLabel },
        { label: "Time", value: signedInAt },
        { label: "Status", value: "Signed in" },
      ]}
      note="If this was you, you do not need to do anything."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Someone signed in to your account from another device.</EmailBody>
        <EmailNotice variant="warning" title="Was this not you?">Please end all sessions in Settings, change your password and create new API keys.</EmailNotice>
        <EmailButton href={`${EMAIL.siteUrl}/settings#login-history`}>See Your Sign-Ins</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
