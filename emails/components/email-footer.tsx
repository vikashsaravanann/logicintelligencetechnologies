import { Section, Text, Link, Hr } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";

interface EmailFooterProps {
  unsubscribeUrl?: string;
  signature?: string;
  msmeRegistration?: string;
  registeredAddress?: string;
}

/**
 * CSC Circle-inspired clean governance & contact footer for Logic Intelligence Technologies.
 * Zero external team/leadership rosters — strictly official LIT support, governance links,
 * address, MSME Udyam registration, and copyright.
 */
export const EmailFooter = ({
  unsubscribeUrl,
  signature,
  msmeRegistration = EMAIL.msmeRegistration,
  registeredAddress = EMAIL.registeredAddress,
}: EmailFooterProps) => {
  const navItems = [
    { label: "Help & FAQ", href: `${EMAIL.siteUrl}/help-center` },
    { label: "Contact", href: `${EMAIL.siteUrl}/contact` },
    { label: "Pricing", href: `${EMAIL.siteUrl}/pricing` },
    { label: "Security", href: `${EMAIL.siteUrl}/security` },
    { label: "Privacy Policy", href: `${EMAIL.siteUrl}/privacy` },
    { label: "Terms", href: `${EMAIL.siteUrl}/terms` },
  ];

  return (
    <Section className="ref-footer" style={footer}>
      {signature ? (
        <Text style={sigText}>
          Warm regards,
          <br />
          <strong style={{ color: EMAIL.colors.inkPrimary }}>{signature}</strong>
          <br />
          <span style={{ color: EMAIL.colors.muted }}>{EMAIL.company}</span>
        </Text>
      ) : null}

      <Text style={supportText}>
        Questions or need engineering support? Visit{" "}
        <Link href={`${EMAIL.siteUrl}/support`} style={supportLink}>
          our support desk
        </Link>{" "}
        or email{" "}
        <Link href={`mailto:${EMAIL.supportEmail}`} style={supportLink}>
          {EMAIL.supportEmail}
        </Link>
        .
      </Text>

      <Hr style={divider} />

      <Text style={navLinks}>
        {navItems.map((item, idx) => (
          <React.Fragment key={item.href}>
            <Link href={item.href} style={footerLink}>
              {item.label}
            </Link>
            {idx < navItems.length - 1 ? "  ·  " : ""}
          </React.Fragment>
        ))}
      </Text>

      {unsubscribeUrl ? (
        <Text style={unsubText}>
          You are receiving updates from {EMAIL.company}.{" "}
          <Link href={unsubscribeUrl} style={unsubLink}>
            Manage preferences or unsubscribe
          </Link>
          .
        </Text>
      ) : null}

      <Text style={companyInfo}>
        <strong>{EMAIL.company}</strong>
        <br />
        {registeredAddress}
        <br />
        UDYAM Registration: {msmeRegistration}
      </Text>

      <Text style={copyright}>
        &copy; {new Date().getFullYear()} {EMAIL.company}. All rights reserved.
      </Text>
    </Section>
  );
};

const footer = {
  padding: "32px 32px 28px 32px",
  textAlign: "center" as const,
  backgroundColor: EMAIL.colors.footerBg,
  borderTop: `1px solid ${EMAIL.colors.footerBorder}`,
};

const sigText = {
  color: EMAIL.colors.muted,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "0 0 18px 0",
  fontFamily: EMAIL.fontSans,
};

const supportText = {
  color: EMAIL.colors.muted,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "0 0 18px 0",
  fontFamily: EMAIL.fontSans,
};

const supportLink = {
  color: EMAIL.colors.link,
  textDecoration: "underline",
  fontWeight: "600" as const,
};

const divider = {
  borderColor: EMAIL.colors.divider,
  margin: "0 auto 18px auto",
  maxWidth: "420px",
};

const navLinks = {
  color: EMAIL.colors.faint,
  fontSize: "11px",
  lineHeight: "20px",
  margin: "0 0 16px 0",
  fontFamily: EMAIL.fontSans,
};

const footerLink = {
  color: EMAIL.colors.footerLink,
  textDecoration: "underline",
  fontWeight: "600" as const,
};

const unsubText = {
  color: EMAIL.colors.faint,
  fontSize: "11px",
  lineHeight: "17px",
  margin: "0 0 14px 0",
  fontFamily: EMAIL.fontSans,
};

const unsubLink = {
  color: EMAIL.colors.muted,
  textDecoration: "underline",
};

const companyInfo = {
  color: EMAIL.colors.muted,
  fontSize: "11px",
  lineHeight: "18px",
  margin: "0 0 10px 0",
  fontFamily: EMAIL.fontSans,
};

const copyright = {
  color: EMAIL.colors.faint,
  fontSize: "11px",
  lineHeight: "16px",
  margin: 0,
  fontFamily: EMAIL.fontSans,
};

export default EmailFooter;
