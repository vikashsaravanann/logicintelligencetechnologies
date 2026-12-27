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

const { footText, footStrong } = EMAIL.colors;
const small: React.CSSProperties = { fontFamily: EMAIL.font, fontSize: "13px", lineHeight: "20px", color: footText, textAlign: "center" };
const link: React.CSSProperties = { color: footStrong, fontWeight: 600, textDecoration: "underline" };

/** Who writes and from where, the links of the website's footer in the same order, and the way out. */
export function EmailFooter({ unsubscribeUrl, signature }: EmailFooterProps) {
  return (
    <div>
      {signature ? <div style={{ ...small, fontSize: "15px", lineHeight: "22px", margin: "0 0 18px 0" }}>Warm regards, <strong style={{ color: footStrong }}>{signature}</strong></div> : null}
      <div className="lit-name" style={{ fontFamily: EMAIL.titleFont, fontSize: "24px", lineHeight: "30px", letterSpacing: "-0.3px", color: footStrong, textAlign: "center", whiteSpace: "nowrap" }}>{COMPANY.legalName}</div>
      <div style={{ ...small, marginTop: "4px" }}>{COMPANY.address}</div>
      <div style={small}><a href={`tel:${COMPANY.phone.replace(/[^\d+]/g, "")}`} style={link}>{COMPANY.phone}</a> &nbsp; <a href={`mailto:${COMPANY.email}`} style={link}>{COMPANY.email}</a></div>
      <div style={{ ...small, fontFamily: EMAIL.mono, fontSize: "12px", whiteSpace: "nowrap" }}>{COMPANY.registration.msmeUdyamNumber}</div>
      <table role="presentation" cellPadding={0} cellSpacing={0} align="center" style={{ margin: "14px auto 12px auto" }}>
        <tbody>
          <tr>
            {CHANNELS.map(([name, href, icon]) => (
              <td key={name} style={{ padding: "0 4px" }}>
                <a href={href}><Img src={`${site}/images/social/${icon}-circle.png`} alt={name} width={32} height={32} style={{ display: "block", borderRadius: "16px" }} /></a>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <div style={{ ...small, lineHeight: "25px" }}>
        {LINKS.map(([label, path], index) => (
          <React.Fragment key={path}>{index ? " \u00a0 " : null}<a href={`${site}/${path}`} style={{ ...link, fontWeight: 400, whiteSpace: "nowrap" }}>{label}</a></React.Fragment>
        ))}
      </div>
      {unsubscribeUrl ? <div style={{ ...small, marginTop: "14px" }}>You receive this because you subscribed. <a href={unsubscribeUrl} style={link}>Unsubscribe</a></div> : null}
      <div style={{ ...small, marginTop: "14px", fontSize: "12px" }}>&copy; {new Date().getFullYear()} {COMPANY.legalName}. All rights reserved.</div>
    </div>
  );
}

export default EmailFooter;
