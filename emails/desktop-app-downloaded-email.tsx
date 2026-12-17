import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailInfoGrid,
  EmailInfoRow,
  EmailStepList,
  EmailTitle,
  TemplateAHighlightCard,
} from "./components/email-content";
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
      template="A"
      brandLogo="logic-si"
      design="onboarding"
      preview={`Your ${platform} installer for Logic Super Intelligence is ready to activate.`}
      eyebrow="Logic Super Intelligence · Native Desktop"
      heroTitle="Logic SI Desktop is ready on your machine."
      heroCaption={`Follow the quick activation steps below to open Logic Super Intelligence (${platform}) and sign in seamlessly via Google, GitHub, or Email OTP.`}
      photoOverlayTitle="Liquid Glass Desktop"
      photoOverlaySubtitle="Opus 0.1 · Cadence 0.1 · Symphony 0.1"
      photoOverlayCopy="Full native vibrancy, system shortcuts, voice mode, and RFC 8252 single-click OAuth handoff."
      photoOverlayCtaLabel="OPEN DOWNLOADS HUB"
      photoOverlayCtaHref={downloadUrl}
    >
      <EmailContent>
        <EmailTitle>
          Downloaded <EmailHighlight>{platform}</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          You recently requested or downloaded the native Logic Super Intelligence Desktop installer. Here is your quick-start activation checklist.
        </EmailBody>

        <TemplateAHighlightCard
          headingAbove="Desktop"
          cardTitle="30-Second Activation"
          accentWordLeft="macOS"
          accentWordRight="Windows"
        >
          {isMac
            ? "Double-click the .dmg file, drag Logic Super Intelligence into Applications, then Right-Click → Open on first launch if Gatekeeper prompts."
            : "Run Setup .exe (click More info → Run anyway if Windows SmartScreen prompts), then launch Logic SI from your Start Menu."}
        </TemplateAHighlightCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Platform" value={platform} />
          <EmailInfoRow label="Installer" value={fileName} />
          <EmailInfoRow label="Release" value={version} />
          <EmailInfoRow label="Auth Bridge" value="Google · GitHub · Email OTP" />
        </EmailInfoGrid>

        <EmailStepList
          steps={
            isMac
              ? [
                  { title: "Mount & Copy", desc: "Open Logic-Super-Intelligence-macOS-Universal.dmg and drag the app into Applications." },
                  { title: "Approve First Open", desc: "If macOS prompts 'unidentified developer', Control-click the app in Applications → Open (or Settings → Privacy & Security → Open Anyway)." },
                  { title: "Sign In Cleanly", desc: "Click Continue with Google, GitHub, or Email to link your workspace automatically." },
                ]
              : [
                  { title: "Run Setup", desc: "Double-click Logic-Super-Intelligence-Windows-Setup.exe (or .msi)." },
                  { title: "SmartScreen Notice", desc: "Click 'More info' → 'Run anyway' if Windows Defender prompts for this beta release." },
                  { title: "Launch & Connect", desc: "Sign in via the browser handoff to unlock Logic SI on Windows." },
                ]
          }
        />

        <EmailButton href={signInUrl}>Open Logic SI Workspace</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
