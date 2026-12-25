import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted } from "./components/email-content";

interface PasswordResetEmailProps {
  fullName: string;
  resetLink: string;
}

export const PasswordResetEmail = ({
  fullName,
  resetLink,
}: PasswordResetEmailProps) => {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="security"
      preview="Reset your password — Logic Intelligence Technologies"
      eyebrow="Security"
      title="Reset your password"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>We received a request to choose a new password for your account.</EmailBody>
        <EmailButton href={resetLink}>Choose New Password</EmailButton>
        <EmailMuted center>The link works once and only for a short time. If you did not ask for this, you can ignore this email. Your password stays the same.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
};

export default PasswordResetEmail;
