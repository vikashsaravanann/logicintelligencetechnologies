import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailContent, EmailTitle, EmailBody, EmailMuted } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface EmailVerificationCodeEmailProps {
  recipientName?: string;
  code?: string;
  expiresInMinutes?: number;
}

/** 6-digit code that confirms a new account's email address. */
export default function EmailVerificationCodeEmail({
  recipientName = "there",
  code = "482913",
  expiresInMinutes = 10,
}: EmailVerificationCodeEmailProps) {
  return (
    <EmailLayout preview={`Your verification code is ${code}`}>
      <EmailHeader subBrand="Verify your email" />
      <EmailContent>
        <EmailTitle>Your verification code</EmailTitle>
        <EmailBody>
          Hi {recipientName}, enter this code on the sign-up page to confirm your email address.
        </EmailBody>
        <p
          style={{
            fontFamily: EMAIL.fontMono,
            fontSize: "32px",
            fontWeight: 700,
            letterSpacing: "10px",
            textAlign: "center",
            color: "#16134A",
            background: "#FFFFFF",
            border: "1px solid #F1E1D6",
            borderRadius: "12px",
            padding: "18px 0",
            margin: "24px 0",
          }}
        >
          {code}
        </p>
        <EmailMuted>
          The code expires in {expiresInMinutes} minutes. If you did not try to create an account, you can ignore this email —
          nothing will happen without the code.
        </EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
