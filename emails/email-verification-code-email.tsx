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
    <EmailLayout
      template="B"
      brandLogo="logic-si"
      design="verification"
      preview={`Your verification code is ${code}`}
      heroHeadline="VERIFY YOUR EMAIL"
      heroScriptLine="Logic Super Intelligence"
      sectionScriptHeading="Verification Code"
      envelopeSlip={{
        title: "SIGN-UP VERIFICATION SLIP",
        rows: [
          {
            leftLabel: "Verification Code",
            leftValue: code,
            rightLabel: "Valid For",
            rightValue: `${expiresInMinutes} mins`,
          },
        ],
      }}
      envelopeFootnote={`Never share this code. Expires automatically in ${expiresInMinutes} minutes.`}
    >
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
            color: "#111827",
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
