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
      template="A"
      brandLogo="logic-si"
      design="onboarding"
      preview={`How to activate Logic Super Intelligence on ${devicePlatform}.`}
      eyebrow="Logic Super Intelligence · Mobile Release"
      heroTitle="Logic SI in your pocket."
      heroCaption={`Follow these verified steps to install, trust, and open Logic Super Intelligence on ${devicePlatform}.`}
      photoOverlayTitle="Full-Screen Mobile App"
      photoOverlaySubtitle="iPhone 14 Pro / iOS & Android Ready"
      photoOverlayCopy="Voice animations, PDF analysis, dark liquid glass, and zero browser chrome when launched from your Home Screen."
      photoOverlayCtaLabel="OPEN MOBILE DOWNLOADS"
      photoOverlayCtaHref={downloadsUrl}
    >
      <EmailContent>
        <EmailTitle>
          Activate on <EmailHighlight>{devicePlatform}</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Your mobile installer for Logic Super Intelligence was generated. Complete the one-time system trust steps below so the icon launches full-screen.
        </EmailBody>

        <TemplateAHighlightCard
          headingAbove="Mobile"
          cardTitle="1-Minute Device Setup"
          accentWordLeft="iOS"
          accentWordRight="Android"
        >
          {isIos
            ? "On iPhone (iOS 16/17/18): open Settings → Profile Downloaded → Install. Logic SI appears directly on your Home Screen."
            : "On Android: open the downloaded .apk, enable 'Install unknown apps' for your browser once, tap Install, and open Logic SI."}
        </TemplateAHighlightCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Track" value={devicePlatform} />
          <EmailInfoRow label="Bundle ID" value="in.logicintelligencetechnologies.logicsi" />
          <EmailInfoRow label="Sync" value="Instant Cloud & Memory Sync" />
        </EmailInfoGrid>

        <EmailStepList
          steps={[
            { title: "Step 1 — Download in Safari / Chrome", desc: `Tap the mobile installer button at ${downloadsUrl}.` },
            { title: "Step 2 — Approve Profile / Package", desc: isIos ? "Open iPhone Settings → Profile Downloaded → Install → enter Passcode." : "Tap Open on the APK notification and allow install from your browser." },
            { title: "Step 3 — Launch from Home Screen", desc: "Tap the Logic SI icon and sign in with Google, GitHub, or Email." },
          ]}
        />

        <EmailButton href={launchUrl}>Launch Logic SI Now</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
