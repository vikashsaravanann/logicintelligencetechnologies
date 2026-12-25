import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailCard, EmailBulletList } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

interface WelcomeEmailProps {
  fullName?: string;
  email?: string;
}

export const WelcomeEmail = ({ fullName, email }: WelcomeEmailProps) => {
  const name = fullName || (email ? email.split("@")[0] : undefined);
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="welcome"
      preview="Your account is ready. Ask a question, add a document or start a project."
      eyebrow="Welcome"
      title="Welcome to Logic Super Intelligence"
      intro="Ask a question, add a document or start a project."
    >
      <EmailContent>
        <EmailGreeting name={name} />
        <EmailBody>Your account with Logic Intelligence Technologies is ready. Sign in at any time to use Logic Super Intelligence.</EmailBody>
        <EmailCard title="What you can do">
          <EmailBulletList items={["Ask questions and choose between five Logic models", "Search the web with sources", "Work with your documents", "Talk to Logic instead of typing"]} />
        </EmailCard>
        <EmailButton href={`${EMAIL.siteUrl}/login`}>Open Your Workspace</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
};

export default WelcomeEmail;
