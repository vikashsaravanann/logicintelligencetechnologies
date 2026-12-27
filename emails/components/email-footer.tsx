import { Img } from "@react-email/components";
import * as React from "react";
import { COMPANY, whatsappChatUrl } from "@/config/company";
import { EMAIL } from "./email-styles";

export interface EmailFooterProps {
  unsubscribeUrl?: string;
  /** The person or team who writes, for a personal ending. */
  signature?: string;
}

const site = COMPANY.websiteUrl;
/** The links of the website's footer, in the same order. */
const LINKS = [["Contact", "contact"], ["Book Consultation (₹49)", "book-consultation"], ["Pricing", "pricing"], ["Developer Docs", "docs"], ["Developer Console", "console"], ["CLI & Downloads", "downloads"], ["Privacy Policy", "privacy"], ["Terms and Conditions", "terms"], ["DPA", "dpa"], ["Acceptable Use", "acceptable-use"], ["Refund Policy", "refund-policy"], ["Service Delivery Policy", "delivery-policy"], ["Cookie Policy", "cookie-policy"], ["Accessibility", "accessibility"], ["AI Transparency", "ai-transparency"], ["Data Retention", "data-retention"], ["Security", "security"]] as const;
const CHANNELS = [["Instagram", COMPANY.instagramUrl, "instagram"], ["LinkedIn", COMPANY.linkedinUrl, "linkedin"], ["WhatsApp", whatsappChatUrl(), "whatsapp"], ["Email", `mailto:${COMPANY.email}`, "email"]] as const;

// The colours of the website's footer.
const INK = "#121826";
const SOFT = "#3F5165";
const BLUE = "#1565C0";
const EDGE = "#DFE7EF";
const small: React.CSSProperties = { fontFamily: EMAIL.font, fontSize: "13px", lineHeight: "20px", color: SOFT, textAlign: "center" };
const head: React.CSSProperties = { ...small, fontSize: "14px", fontWeight: 700, color: INK, margin: "0 0 8px 0" };
const col: React.CSSProperties = { width: "50%", padding: "0 12px", verticalAlign: "top", textAlign: "center" };

/** The footer of the website as an email table: the same links, columns, logo card and closing line. */
export function EmailFooter({ unsubscribeUrl, signature }: EmailFooterProps) {
  return (
    <div>
      {signature ? <div style={{ ...small, fontSize: "14px", margin: "0 0 20px 0" }}>Warm regards, <strong style={{ color: INK }}>{signature}</strong></div> : null}
      <div style={{ ...small, lineHeight: "26px", paddingBottom: "18px" }}>
        {LINKS.map(([label, path], index) => (
          <React.Fragment key={path}>{index ? " \u00a0 " : null}<a href={`${site}/${path}`} style={{ color: INK, fontWeight: 600, textDecoration: "underline", whiteSpace: "nowrap" }}>{label}</a></React.Fragment>
        ))}
      </div>
      <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ borderTop: `1px solid ${EDGE}` }}>
        <tbody>
          <tr><td colSpan={2} style={{ height: "24px", fontSize: "1px", lineHeight: "24px" }}>&nbsp;</td></tr>
          <tr>
            <td className="lit-col" align="center" style={col}>
              <div style={head}>Stay Connected</div>
              <div style={small}>Connect with {COMPANY.legalName} for custom websites, AI chatbots and SaaS platforms.</div>
              <table role="presentation" cellPadding={0} cellSpacing={0} align="center" style={{ margin: "14px auto" }}>
                <tbody>
                  <tr>
                    {CHANNELS.map(([name, href, icon]) => (
                      <td key={name} style={{ padding: "0 3px" }}>
                        <a href={href}><Img src={`${site}/images/social/${icon}-circle.png`} alt={name} width={32} height={32} style={{ display: "block", border: `1px solid ${EDGE}`, borderRadius: "17px" }} /></a>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
              <table role="presentation" cellPadding={0} cellSpacing={0} align="center" style={{ margin: "0 auto" }}>
                <tbody>
                  <tr>
                    <td {...{ bgcolor: INK }} style={{ backgroundColor: INK, borderRadius: "12px" }}>
                      <a href={`${site}/book-consultation`} style={{ display: "inline-block", padding: "10px 16px", fontFamily: EMAIL.font, fontSize: "13px", lineHeight: "18px", fontWeight: 600, color: "#FFFFFF", textDecoration: "none", whiteSpace: "nowrap" }}>Book Consultation</a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
            <td className="lit-col" align="center" style={col}>
              <div style={head}>Engineering Systems That Scale</div>
              <div style={small}>{COMPANY.legalName} designs and builds production web applications, voice intelligence systems, Health Care platforms and AI agents.</div>
              <div style={{ ...small, marginTop: "12px", fontFamily: EMAIL.mono, fontSize: "12px", fontWeight: 700, letterSpacing: "0.08em", color: BLUE }}>LOGIC. INTELLIGENCE. SCALE.</div>
            </td>
          </tr>
          <tr>
            <td colSpan={2} className="lit-col" align="center" style={{ padding: "22px 0 0 0" }}>
              {/* A row of its own: the company name needs the full width to stand on one line. */}
              <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ backgroundColor: "#FFFFFF", border: `1px solid ${EDGE}`, borderRadius: EMAIL.radius, borderCollapse: "separate" }}>
                <tbody>
                  <tr>
                    <td align="center" style={{ padding: "18px 10px" }}>
                      <a href={site}><Img src={`${site}/email-assets/logos/lit-company-round.png`} alt={`Logo of ${COMPANY.legalName}`} width={76} height={76} style={{ display: "block", margin: "0 auto 10px auto", border: `1px solid ${EDGE}`, borderRadius: "39px" }} /></a>
                      <div className="lit-name" style={{ ...small, fontFamily: EMAIL.titleFont, fontSize: "17px", lineHeight: "24px", fontWeight: 600, color: INK, whiteSpace: "nowrap" }}>{COMPANY.legalName}</div>
                      <div style={{ ...small, marginTop: "4px" }}>{COMPANY.location.addressLine}, {COMPANY.location.city}, {COMPANY.location.state}</div>
                      <div style={{ ...small, marginTop: "4px", fontFamily: EMAIL.mono, fontSize: "12px", whiteSpace: "nowrap" }}>{COMPANY.registration.msmeUdyamNumber}</div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
      {unsubscribeUrl ? <div style={{ ...small, marginTop: "18px" }}>You receive this because you subscribed. <a href={unsubscribeUrl} style={{ color: INK, fontWeight: 600, textDecoration: "underline" }}>Unsubscribe</a></div> : null}
      <div style={{ ...small, marginTop: "22px", paddingTop: "16px", borderTop: `1px solid ${EDGE}`, fontSize: "12px" }}>
        &copy; {new Date().getFullYear()} {COMPANY.legalName}. All rights reserved.<br />
        Engineered in Coimbatore, India &middot; <a href={`mailto:${COMPANY.email}`} style={{ color: SOFT, textDecoration: "none" }}>{COMPANY.email}</a>
      </div>
    </div>
  );
}

export default EmailFooter;
