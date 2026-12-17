import { Section, Text, Link, Img } from "@react-email/components";
import * as React from "react";
import { COMPANY, whatsappChatUrl } from "@/config/company";

export type EmailTemplateKind = "A" | "B";
export type EmailBrandLogo = "lit" | "logic-si";

const SITE_URL = COMPANY.websiteUrl;

export const WEBSITE_FOOTER_LINKS = [
  { label: "Contact", href: `${SITE_URL}/contact` },
  { label: "Book Consultation — ₹49", href: `${SITE_URL}/book-consultation` },
  { label: "Pricing", href: `${SITE_URL}/pricing` },
  { label: "Developer Docs", href: `${SITE_URL}/docs` },
  { label: "Developer Console", href: `${SITE_URL}/console` },
  { label: "CLI & Downloads", href: `${SITE_URL}/downloads` },
  { label: "Privacy Policy", href: `${SITE_URL}/privacy` },
  { label: "Terms and Conditions", href: `${SITE_URL}/terms` },
  { label: "DPA", href: `${SITE_URL}/dpa` },
  { label: "Acceptable Use", href: `${SITE_URL}/acceptable-use` },
  { label: "Refund Policy", href: `${SITE_URL}/refund-policy` },
  { label: "Service Delivery Policy", href: `${SITE_URL}/delivery-policy` },
  { label: "Cookie Policy", href: `${SITE_URL}/cookie-policy` },
  { label: "Accessibility", href: `${SITE_URL}/accessibility` },
  { label: "AI Transparency", href: `${SITE_URL}/ai-transparency` },
  { label: "Data Retention", href: `${SITE_URL}/data-retention` },
  { label: "Security", href: `${SITE_URL}/security` },
] as const;

export const WEBSITE_SOCIALS = [
  {
    label: "Instagram",
    href: COMPANY.instagramUrl,
    icon: `${SITE_URL}/images/social/instagram-circle.png`,
  },
  {
    label: "LinkedIn",
    href: COMPANY.linkedinUrl,
    icon: `${SITE_URL}/images/social/linkedin-circle.png`,
  },
  {
    label: "WhatsApp",
    href: whatsappChatUrl(),
    icon: `${SITE_URL}/images/social/whatsapp-circle.png`,
  },
  {
    label: "Email",
    href: `mailto:${COMPANY.email}`,
    icon: `${SITE_URL}/images/social/email-circle.png`,
  },
] as const;

export const WEBSITE_PRODUCTS = [
  { name: "Logic Voice", logo: `${SITE_URL}/images/logos/email/logic-voice.png`, href: `${SITE_URL}/logicvoice` },
  { name: "Groundline", logo: `${SITE_URL}/images/logos/email/groundline.png`, href: `${SITE_URL}/groundline` },
  { name: "Campus Drivers", logo: `${SITE_URL}/images/logos/email/campus-drivers.png`, href: `${SITE_URL}/products/campus-drivers` },
  { name: "Health Care", logo: `${SITE_URL}/images/logos/email/health-care.png`, href: `${SITE_URL}/healthcare` },
] as const;

export interface WebsiteEmailFooterProps {
  template?: EmailTemplateKind;
  unsubscribeUrl?: string;
  signature?: string;
  msmeRegistration?: string;
  registeredAddress?: string;
}

/**
 * Exact email-safe table replication of src/components/layout/footer.tsx.
 * Matches template palette (Template A: clean #FAF8F5 cream-white & coral #E26045 border;
 * Template B: warm #FAF7F3 ivory w/ espresso #3B251B border & ink).
 */
export function WebsiteEmailFooter({
  template = "A",
  unsubscribeUrl,
  signature,
  msmeRegistration = COMPANY.registration.msmeUdyamNumber,
  registeredAddress = `${COMPANY.location.addressLine}, ${COMPANY.location.city}, ${COMPANY.location.state} ${COMPANY.location.postalCode}, ${COMPANY.location.country}`,
}: WebsiteEmailFooterProps) {
  const isB = template === "B";
  const bg = isB ? "#FAF7F3" : "#FFFFFF";
  const border = isB ? "#D8C7C9" : "#E5E7EB";
  const ink = isB ? "#3B251B" : "#0A0A0C";
  const muted = isB ? "#6B4E42" : "#52677C";
  const accent = isB ? "#3B251B" : "#0A0A0C";
  const ctaBg = isB ? "#3B251B" : "#0A0A0C";
  const cardBg = "#FFFFFF";
  const year = new Date().getFullYear();

  return (
    <Section
      className="lit-footer-wrap"
      style={{
        backgroundColor: bg,
        borderTop: `1px solid ${border}`,
        padding: "26px 20px 22px 20px",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif",
        color: ink,
      }}
    >
      {signature ? (
        <Text style={{ margin: "0 0 16px 0", fontSize: "13px", lineHeight: "20px", color: muted, textAlign: "center" }}>
          Warm regards, <strong style={{ color: ink }}>{signature}</strong> · {COMPANY.legalName}
        </Text>
      ) : null}

      {/* Top Legal & Navigation Strip — verbatim footer links */}
      <Text
        style={{
          margin: "0 0 18px 0",
          fontSize: "11px",
          lineHeight: "20px",
          color: ink,
          textAlign: "center",
        }}
      >
        {WEBSITE_FOOTER_LINKS.map((link, idx) => (
          <React.Fragment key={link.href}>
            <Link
              href={link.href}
              style={{
                color: ink,
                fontWeight: 600,
                textDecoration: "underline",
              }}
            >
              {link.label}
            </Link>
            {idx < WEBSITE_FOOTER_LINKS.length - 1 ? "  ·  " : ""}
          </React.Fragment>
        ))}
      </Text>

      {/* Active 4-Product Family Row */}
      <Text
        style={{
          margin: "0 0 8px 0",
          fontSize: "10px",
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          whiteSpace: "nowrap",
          color: accent,
          textAlign: "center",
        }}
      >
        LOGIC INTELLIGENCE TECHNOLOGIES
      </Text>
      <Text
        style={{
          margin: "0 0 10px 0",
          fontSize: "10.5px",
          color: muted,
          textAlign: "center",
        }}
      >
        From the Logic Intelligence Technologies family
      </Text>
      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{
          borderTop: `1px solid ${border}`,
          borderBottom: `1px solid ${border}`,
          margin: "0 0 18px 0",
          padding: "14px 0",
          tableLayout: "fixed",
        }}
      >
        <tbody>
          <tr>
            {WEBSITE_PRODUCTS.map((p) => (
              <td key={p.name} align="center" style={{ padding: "6px 4px", verticalAlign: "top" }}>
                <Link href={p.href} style={{ textDecoration: "none", color: ink }}>
                  <Img
                    src={p.logo}
                    alt={p.name}
                    width={36}
                    height={36}
                    style={{
                      display: "block",
                      margin: "0 auto 5px auto",
                      width: "36px",
                      height: "36px",
                      borderRadius: "18px",
                      border: `1px solid ${border}`,
                    }}
                  />
                  <span style={{ display: "block", fontSize: "10.5px", fontWeight: 600, lineHeight: "14px", color: ink }}>
                    {p.name}
                  </span>
                </Link>
              </td>
            ))}
          </tr>
        </tbody>
      </table>

      {/* 3-Column Website Editorial Grid (responsive stacked on mobile) */}
      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        className="lit-footer-grid"
        style={{ margin: "0 0 16px 0" }}
      >
        <tbody>
          <tr>
            {/* LEFT — Stay Connected */}
            <td
              className="lit-footer-col"
              width="34%"
              style={{ verticalAlign: "top", padding: "0 8px 14px 0", textAlign: "left" }}
            >
              <Text style={{ margin: "0 0 6px 0", fontSize: "12px", fontWeight: 700, color: ink }}>
                Stay Connected
              </Text>
              <Text style={{ margin: "0 0 10px 0", fontSize: "10.5px", lineHeight: "16px", color: muted }}>
                Connect with {COMPANY.legalName} for custom websites, omnichannel AI chatbots, and SaaS platforms.
              </Text>
              <table role="presentation" cellPadding={0} cellSpacing={0} style={{ margin: "0 0 10px 0" }}>
                <tbody>
                  <tr>
                    {WEBSITE_SOCIALS.map((s) => (
                      <td key={s.label} style={{ paddingRight: "6px" }}>
                        <Link href={s.href} style={{ textDecoration: "none" }}>
                          <Img
                            src={s.icon}
                            alt={s.label}
                            width={26}
                            height={26}
                            style={{
                              display: "block",
                              width: "26px",
                              height: "26px",
                              borderRadius: "13px",
                              border: `1px solid ${border}`,
                            }}
                          />
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
              <Link
                href={`${SITE_URL}/book-consultation`}
                style={{
                  display: "inline-block",
                  backgroundColor: ctaBg,
                  color: "#FFFFFF",
                  fontSize: "10.5px",
                  fontWeight: 600,
                  padding: "7px 14px",
                  borderRadius: "999px",
                  textDecoration: "none",
                }}
              >
                Book Consultation
              </Link>
            </td>

            {/* CENTER — Engineering Systems That Scale */}
            <td
              className="lit-footer-col"
              width="33%"
              style={{ verticalAlign: "top", padding: "0 8px 14px 8px", textAlign: "center" }}
            >
              <Text style={{ margin: "0 0 6px 0", fontSize: "12px", fontWeight: 700, color: ink }}>
                Engineering Systems That Scale
              </Text>
              <Text style={{ margin: "0 0 8px 0", fontSize: "10.5px", lineHeight: "16px", color: muted }}>
                {COMPANY.legalName} builds production web applications, voice intelligence systems, Health Care platforms, and omnichannel AI agents.
              </Text>
              <Text
                style={{
                  margin: 0,
                  fontFamily: "'Courier New', ui-monospace, monospace",
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "1.4px",
                  color: accent,
                }}
              >
                LOGIC. INTELLIGENCE. SCALE.
              </Text>
            </td>

            {/* RIGHT — Circular Identity Card */}
            <td
              className="lit-footer-col"
              width="33%"
              style={{ verticalAlign: "top", padding: "0 0 14px 8px", textAlign: "center" }}
            >
              <table
                role="presentation"
                width="100%"
                cellPadding={0}
                cellSpacing={0}
                style={{
                  backgroundColor: cardBg,
                  border: `1px solid ${border}`,
                  borderRadius: "12px",
                }}
              >
                <tbody>
                  <tr>
                    <td align="center" style={{ padding: "12px 10px" }}>
                      <Img
                        src={`${SITE_URL}/email-assets/logos/lit-circle-footer.png`}
                        alt={COMPANY.legalName}
                        width={40}
                        height={40}
                        style={{
                          display: "block",
                          margin: "0 auto 6px auto",
                          width: "40px",
                          height: "40px",
                          borderRadius: "20px",
                          border: `1px solid ${border}`,
                        }}
                      />
                      <Text style={{ margin: "0 0 3px 0", fontSize: "11px", fontWeight: 700, color: ink }}>
                        {COMPANY.legalName}
                      </Text>
                      <Text style={{ margin: "0 0 2px 0", fontSize: "10px", lineHeight: "14px", color: muted }}>
                        {registeredAddress}
                      </Text>
                      <Text
                        style={{
                          margin: 0,
                          fontFamily: "'Courier New', ui-monospace, monospace",
                          fontSize: "9.5px",
                          color: muted,
                        }}
                      >
                        {msmeRegistration}
                      </Text>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      {unsubscribeUrl ? (
        <Text style={{ margin: "0 0 10px 0", fontSize: "10.5px", lineHeight: "16px", color: muted, textAlign: "center" }}>
          Receiving updates from {COMPANY.legalName}.{" "}
          <Link href={unsubscribeUrl} style={{ color: ink, fontWeight: 600, textDecoration: "underline" }}>
            Manage preferences or unsubscribe
          </Link>
          .
        </Text>
      ) : null}

      {/* Bottom Copyright Strip — verbatim footer bottom bar */}
      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{ borderTop: `1px solid ${border}`, paddingTop: "12px" }}
      >
        <tbody>
          <tr>
            <td align="center" style={{ fontSize: "10.5px", lineHeight: "16px", color: muted }}>
              &copy; {year} {COMPANY.legalName}. All rights reserved. &nbsp;&middot;&nbsp; Engineered in Coimbatore, India &nbsp;&middot;&nbsp;{" "}
              <Link href={`mailto:${COMPANY.email}`} style={{ color: ink, textDecoration: "none" }}>
                {COMPANY.email}
              </Link>
            </td>
          </tr>
        </tbody>
      </table>
    </Section>
  );
}
