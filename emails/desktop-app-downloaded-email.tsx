import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow, EmailStepList } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface DesktopAppDownloadedEmailProps {
  recipientName?: string;
  platform?: "macOS (Universal .dmg)" | "Windows (Setup .exe)" | "Windows (.msi)";
  fileName?: string;
  version?: string;
  downloadUrl?: string;
  signInUrl?: string;
}

export default function DesktopAppDownloadedEmail({
  recipientName = "Vikash",
  platform = "macOS (Universal .dmg)",
  fileName = "Logic-Super-Intelligence-macOS-Universal.dmg",
  version = "v0.1.0",
  downloadUrl = `${EMAIL.siteUrl}/downloads`,
  signInUrl = `${EMAIL.siteUrl}/logic`,
}: DesktopAppDownloadedEmailProps) {
  const isMac = platform.toLowerCase().includes("mac");

  return (
    <EmailLayout
      brandLogo="logic-si"
      design="onboarding"
      preview={`Your ${platform} installer for Logic Super Intelligence is ready to activate.`}
      eyebrow="Desktop App"
      title={`Install the app on ${platform}`}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Thank you for downloading the desktop app of Logic Super Intelligence. This is how you install it.</EmailBody>

        <EmailInfoGrid>
          <EmailInfoRow label="Platform" value={platform} />
          <EmailInfoRow label="File" value={fileName} />
          <EmailInfoRow label="Version" value={version} />
        </EmailInfoGrid>

        <EmailStepList
          steps={
            isMac
              ? [
                  { title: "Open the file", desc: "Open the .dmg file and move the app to your Applications folder." },
                  { title: "Allow the app", desc: "If your Mac shows a warning, open System Settings, Privacy & Security, and choose Open Anyway." },
                  { title: "Sign in", desc: "Sign in with Google, GitHub or your email address." },
                ]
              : [
                  { title: "Open the file", desc: "Open the setup file and follow the steps." },
                  { title: "Allow the app", desc: "If Windows shows a warning, choose More info and then Run anyway." },
                  { title: "Sign in", desc: "Open the app from the Start menu and sign in." },
                ]
          }
        />

        <EmailButton href={signInUrl}>Open Logic Super Intelligence</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
