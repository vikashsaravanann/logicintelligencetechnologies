import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import {
  EmailContent,
  EmailGreeting,
  EmailBody,
  EmailMuted,
  TemplateAHighlightCard,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

interface WelcomeEmailProps {
  fullName?: string;
  email?: string;
}

export const WelcomeEmail = ({ fullName, email }: WelcomeEmailProps) => {
  const name = fullName || (email ? email.split("@")[0] : undefined);
  return (
    <EmailLayout
      template="A"
      brandLogo="logic-si"
      design="welcome"
      preview="Welcome to Logic Super Intelligence · Logic Intelligence Technologies"
      eyebrow="About Logic Super Intelligence"
      heroTitle="Engineering clarity for modern AI workspaces."
      heroCaption="Logic Opus 0.1, Logic Cadence 0.1, and Logic Symphony 0.1 — built to think, research, and build alongside you."
      photoOverlayTitle="Logic Super Intelligence"
      photoOverlaySubtitle="Opus · Cadence · Symphony"
      photoOverlayCopy="Start with a prompt, attach PDFs or scanned papers, or connect your editor via Universal MCP."
      photoOverlayCtaLabel="OPEN WORKSPACE"
      photoOverlayCtaHref={`${EMAIL.siteUrl}/logic`}
    >
      <EmailHeader />
      <EmailContent>
        <EmailGreeting name={name} />
        <EmailBody>
          Your account with Logic Intelligence Technologies is ready. Sign in
          anytime to launch Logic Super Intelligence or manage your engineering workspace.
        </EmailBody>
        <TemplateAHighlightCard
          headingAbove="Your"
          cardTitle="Workspace Ready"
          accentWordLeft="Logic"
          accentWordRight="Today"
        >
          Access all three active models, real-time web research, voice conversations, and desktop/mobile installers from one account.
        </TemplateAHighlightCard>
        <EmailButton href={`${EMAIL.siteUrl}/login`}>Sign in to Workspace</EmailButton>
        <EmailMuted center>— Logic Intelligence Technologies</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
};

export default WelcomeEmail;
