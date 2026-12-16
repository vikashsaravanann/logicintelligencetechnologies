import { Section, Text, Link, Hr, Img } from "@react-email/components";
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
    <>
      {/* Product family strip (white) */}
      <Section className="ref-products" style={productsWrap}>
        <Text style={productsTitle}>From the Logic Intelligence Technologies family</Text>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ tableLayout: "fixed" }}>
          <tbody>
            <tr>
              {EMAIL.products.map((p) => (
                <td key={p.name} className="ref-product-cell" align="center" style={{ verticalAlign: "top", padding: "0 6px" }}>
                  <Link href={p.href} style={{ textDecoration: "none" }}>
                    <Img
                      className="ref-product-logo"
                      src={`${EMAIL.assetUrl}/${p.logo}`}
                      alt={p.name}
                      width="56"
                      height="56"
                      style={{ display: "block", margin: "0 auto", width: "56px", height: "56px", borderRadius: "28px", border: `1px solid ${EMAIL.colors.surfaceBorder}` }}
                    />
                    <Text style={productName}>{p.name}</Text>
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <Text style={{ ...productsTitle, margin: "16px 0 0 0", fontSize: "13px", textTransform: "none", letterSpacing: 0 }}>
          <Link href={EMAIL.siteUrl} style={{ color: EMAIL.colors.blue, fontWeight: 600, textDecoration: "underline" }}>
            Visit logicintelligencetechnologies.in
          </Link>
        </Text>
      </Section>

      {/* Light-blue footer band */}
      <Section className="ref-footer" style={footer}>
        {signature ? (
          <Text style={sigText}>
            Warm regards,
            <br />
            <strong style={{ color: EMAIL.colors.text }}>{signature}</strong>
            <br />
            <span style={{ color: EMAIL.colors.muted }}>{EMAIL.company}</span>
          </Text>
        ) : null}

        <Text style={supportText}>
          Questions? Visit{" "}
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
          <strong style={{ color: EMAIL.colors.text }}>{EMAIL.company}</strong>
          <br />
          {registeredAddress}
          <br />
          UDYAM Registration: {msmeRegistration}
        </Text>

        <Text style={copyright}>
          &copy; {new Date().getFullYear()} {EMAIL.company}. All rights reserved.
        </Text>
      </Section>
    </>
  );
};

const productsWrap = {
  backgroundColor: "#FFFFFF",
  padding: "26px 24px 24px 24px",
  textAlign: "center" as const,
};

const productsTitle = {
  color: EMAIL.colors.blue,
  fontSize: "12px",
  fontWeight: "600" as const,
  lineHeight: "18px",
  letterSpacing: "0.06em",
  textTransform: "uppercase" as const,
  margin: "0 0 16px 0",
  fontFamily: EMAIL.fontSans,
  textAlign: "center" as const,
};

const productName = {
  color: EMAIL.colors.inkPrimary,
  fontSize: "11px",
  fontWeight: "600" as const,
  lineHeight: "15px",
  margin: "8px 0 0 0",
  fontFamily: EMAIL.fontSans,
  textAlign: "center" as const,
};

const footer = {
  padding: "32px 36px 28px 36px",
  textAlign: "center" as const,
  backgroundColor: EMAIL.colors.footerBg,
  borderTop: `3px solid ${EMAIL.colors.sky}`,
};

const sigText = {
  color: EMAIL.colors.footerText,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "0 0 18px 0",
  fontFamily: EMAIL.fontSans,
};

const supportText = {
  color: EMAIL.colors.footerText,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "0 0 18px 0",
  fontFamily: EMAIL.fontSans,
};

const supportLink = {
  color: EMAIL.colors.footerLink,
  textDecoration: "underline",
  fontWeight: "600" as const,
};

const divider = {
  borderColor: EMAIL.colors.footerBorder,
  margin: "0 auto 18px auto",
  maxWidth: "420px",
};

const navLinks = {
  color: EMAIL.colors.muted,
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
  color: EMAIL.colors.muted,
  fontSize: "11px",
  lineHeight: "17px",
  margin: "0 0 14px 0",
  fontFamily: EMAIL.fontSans,
};

const unsubLink = {
  color: EMAIL.colors.footerLink,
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
  color: EMAIL.colors.muted,
  fontSize: "11px",
  lineHeight: "16px",
  margin: 0,
  fontFamily: EMAIL.fontSans,
};

export default EmailFooter;
