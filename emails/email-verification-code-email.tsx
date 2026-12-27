import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailContent, EmailBody, EmailMuted, EmailCard } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface EmailVerificationCodeEmailProps {
  recipientName?: string;
  code?: string;
  expiresInMinutes?: number;
  /** A new account, or signing in to the Console and the apps with a code. */
  purpose?: "signup" | "signin";
}

/** 6-digit code that confirms a new account's email address. */
export default function EmailVerificationCodeEmail({
  recipientName = "there",
  code = "482913",
  expiresInMinutes = 10,
  purpose = "signup",
}: EmailVerificationCodeEmailProps) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="verification"
      preview={`Your ${purpose === "signin" ? "sign-in" : "verification"} code is ${code}`}
      eyebrow={purpose === "signin" ? "Sign-in" : "Verification"}
      title={purpose === "signin" ? "Your sign-in code" : "Your verification code"}
    >
      <EmailContent>
        <EmailBody>
          {purpose === "signin" ? `Hi ${recipientName}, enter this code on the page where you want to sign in.` : `Hi ${recipientName}, enter this code on the sign-up page to confirm your email address.`}
        </EmailBody>
        <EmailCard>
          <div style={{ fontFamily: EMAIL.mono, fontSize: "32px", lineHeight: "40px", fontWeight: 700, letterSpacing: "8px", textAlign: "center" }}>{code}</div>
        </EmailCard>
        <EmailMuted center>The code is valid for {expiresInMinutes} minutes. Never share it. If you did not ask for it, you can ignore this email.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
