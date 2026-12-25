import * as React from "react";
import { EmailContent, EmailBody, EmailNotice, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

interface Props {
  email?: string;
  ip?: string;
  ipAddress?: string;
  userAgent?: string;
  when?: string;
  loginTimestamp?: string;
  location?: string;
  parsedDevice?: string;
  screenSize?: string;
  timezone?: string;
  timeZone?: string;
}

export default function LoginNotificationEmail({
  email = "—",
  ip,
  ipAddress,
  userAgent = "—",
  when,
  loginTimestamp,
  location,
  parsedDevice,
  screenSize,
  timezone,
  timeZone,
}: Props) {
  const ipVal = ipAddress || ip || "—";
  const whenVal = loginTimestamp || when;
  const deviceVal = parsedDevice || userAgent || "—";
  const tz = timezone || timeZone;

  return (
    <EmailLayout
      brandLogo="logic-si"
      design="security"
      preview="There was a new sign-in to your account."
      eyebrow="Security"
      title="New sign-in to your account"
      action={{ label: "See Your Sign-Ins", href: `${EMAIL.siteUrl}/settings/login-history` }}
    >
      <EmailContent>
        <EmailBody>There was a new sign-in to your account.</EmailBody>
        <EmailInfoGrid title="Sign-in">
          <EmailInfoRow label="Account" value={email} />
          <EmailInfoRow label="Time" value={whenVal || "Just now"} />
          <EmailInfoRow label="Device" value={deviceVal} />
          {location ? <EmailInfoRow label="Location" value={location} /> : null}
          <EmailInfoRow label="IP Address" value={ipVal} />
          {screenSize ? <EmailInfoRow label="Screen" value={screenSize} /> : null}
          {tz ? <EmailInfoRow label="Time Zone" value={tz} /> : null}
        </EmailInfoGrid>
        <EmailNotice variant="warning" title="Was this not you?">Please change your password at once and close all other sessions.</EmailNotice>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
