import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailStepList } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface MobileAppInstalledEmailProps {
  recipientName?: string;
  devicePlatform?: "iOS (.mobileconfig Profile)" | "Android (.apk)" | "Mobile Browser PWA";
  downloadsUrl?: string;
  launchUrl?: string;
}

export default function MobileAppInstalledEmail({
  recipientName = "Vikash",
  devicePlatform = "iOS (.mobileconfig Profile)",
  downloadsUrl = `${EMAIL.siteUrl}/downloads`,
  launchUrl = `${EMAIL.siteUrl}/logic`,
}: MobileAppInstalledEmailProps) {
  const isIos = devicePlatform.toLowerCase().includes("ios");

  return (
    <EmailLayout
      brandLogo="logic-si"
      design="onboarding"
      preview={`How to activate Logic Super Intelligence on ${devicePlatform}.`}
      eyebrow="Mobile App"
      title={`Install the app on ${devicePlatform}`}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>This is how you put Logic Super Intelligence on your phone.</EmailBody>

        <EmailStepList
          steps={[
            { title: "Download", desc: `Open ${downloadsUrl.replace(/^https?:\/\//, "")} on your phone and choose the app.` },
            { title: "Allow", desc: isIos ? "Open Settings, choose Profile Downloaded, then Install, and enter your passcode." : "Open the downloaded file and allow your browser to install it." },
            { title: "Open", desc: "Open the app from your home screen and sign in with Google, GitHub or your email address." },
          ]}
        />

        <EmailButton href={launchUrl}>Open Logic Super Intelligence</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
