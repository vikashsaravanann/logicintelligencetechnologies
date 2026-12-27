import { Body, Head, Html, Img, Preview } from "@react-email/components";
import * as React from "react";
import { COMPANY } from "@/config/company";
import { EmailButton } from "./email-button";
import { EMAIL_DESIGNS, type EmailBrandLogo, type EmailDesign } from "./email-design";
import { EmailFooter } from "./email-footer";
import { EMAIL } from "./email-styles";
import { hasCompanyName } from "@/lib/brand-name";

export interface EmailFact {
  label: string;
  value: React.ReactNode;
}

export interface EmailLayoutProps {
  children: React.ReactNode;
  /** The line that the inbox shows after the subject. */
  preview?: string;
  design?: EmailDesign;
  brandLogo?: EmailBrandLogo;
  /** A few words above the title. */
  eyebrow?: string;
  title: React.ReactNode;
  /** One sentence below the title. */
  intro?: React.ReactNode;
  /** The main facts, two in a row, as in the PDF documents. */
  facts?: EmailFact[];
  /** A short addition at the end. */
  note?: React.ReactNode;
  /** The button at the end, for templates without a button of their own. */
  action?: { label: string; href: string };
}

const { colors } = EMAIL;
const site = COMPANY.websiteUrl;
const BRANDS = {
  lit: { logo: `${site}/email-assets/logos/lit-company-round.png`, name: "LOGIC INTELLIGENCE TECHNOLOGIES", second: "www.logicintelligencetechnologies.in", third: COMPANY.email },
  "logic-si": { logo: `${site}/email-assets/logos/logic-si-logo.png?v=20261218`, name: "LOGIC SUPER INTELLIGENCE", second: "by Logic Intelligence Technologies", third: "www.logicintelligencetechnologies.in" },
} as const;

function Header({ brandLogo }: { brandLogo: EmailBrandLogo }) {
  const brand = BRANDS[brandLogo];
  const small: React.CSSProperties = { fontFamily: EMAIL.font, fontSize: "12px", lineHeight: "18px", color: colors.text };
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} className="lit-header">
      <tbody>
        <tr>
          <td className="lit-head" align="left" style={{ verticalAlign: "middle" }}>
            <a href={site}><Img src={brand.logo} alt={brand.name} width={64} height={64} className="lit-logo" style={{ display: "block", borderRadius: "32px" }} /></a>
          </td>
          <td className="lit-head" align="right" style={{ verticalAlign: "middle" }}>
            <table role="presentation" cellPadding={0} cellSpacing={0} className="lit-brand">
              <tbody>
                <tr>
                  <td align="center" style={{ textAlign: "center" }}>
                    <div className="lit-wordmark" style={{ ...small, fontFamily: EMAIL.titleFont, fontWeight: 600, letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{brand.name}</div>
                    <div style={small}>{brand.second}</div>
                    <div style={small}>{brand.third}</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function Facts({ facts }: { facts: EmailFact[] }) {
  const rows = Array.from({ length: Math.ceil(facts.length / 2) }, (_, i) => facts.slice(i * 2, i * 2 + 2));
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "18px 0", backgroundColor: colors.box, border: `1px solid ${colors.edge}`, borderRadius: EMAIL.radius, borderCollapse: "separate" }}>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r}>
            {row.map((fact, i) => (
              <td key={i} className={r || i ? "lit-fact lit-fact-line" : "lit-fact"} width={row.length === 2 ? "50%" : "100%"} colSpan={row.length === 2 ? 1 : 2} align="center" style={{ padding: "13px 12px", verticalAlign: "top", textAlign: "center", fontFamily: EMAIL.font, color: colors.text, ...(r ? { borderTop: `1px solid ${colors.line}` } : {}) }}>
                <div style={{ fontSize: "12px", lineHeight: "18px" }}>{fact.label}</div>
                <div style={{ fontSize: "15px", lineHeight: "22px", fontWeight: 700, wordBreak: "break-word", overflowWrap: "anywhere" }}>{fact.value}</div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The one frame of all emails, in the design of the company's PDF documents. Everything is a table with plain colours, so
 * that it looks the same in Gmail, Outlook and Apple Mail, on phones, and with pictures switched off.
 */
export function EmailLayout({ children, preview, design = "transactional", brandLogo = "lit", eyebrow, title, intro, facts, note, action }: EmailLayoutProps) {
  const all = React.Children.toArray(children);
  const isFooter = (child: React.ReactNode) => React.isValidElement(child) && child.type === EmailFooter;
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light only" />
        <meta name="x-apple-disable-message-reformatting" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Poppins:wght@600;700&display=swap" />
        <style>{`
          :root { color-scheme: light only; }
          img { max-width: 100%; border: 0; }
          @media only screen and (max-width: 560px) {
            .lit-outer { padding: 0 !important; }
            .lit-page { padding: 22px 16px !important; }
            .lit-foot { padding: 24px 16px !important; }
            .lit-col { display: block !important; width: 100% !important; padding: 0 0 22px 0 !important; }
            .lit-title { font-size: 21px !important; line-height: 28px !important; }
            .lit-title-name { font-size: 18px !important; line-height: 26px !important; }
            .lit-name { font-size: 16px !important; }
            .lit-head { display: block !important; width: 100% !important; text-align: center !important; }
            .lit-logo { margin: 0 auto 10px auto !important; }
            .lit-brand { margin: 0 auto !important; }
            .lit-stack { display: block !important; width: auto !important; }
            .lit-value { padding-top: 0 !important; border-top: 0 !important; }
            .lit-stack { padding-bottom: 6px !important; }
            .lit-fact { display: block !important; width: auto !important; }
            .lit-fact-line { border-top: 1px solid #D9F0FC !important; }
          }
          @media only screen and (max-width: 375px) {
            .lit-title-name { font-size: 16px !important; line-height: 24px !important; }
            .lit-name { font-size: 14px !important; }
          }
          @media only screen and (max-width: 335px) {
            .lit-title-name { font-size: 14px !important; line-height: 22px !important; }
          }
        `}</style>
      </Head>
      {preview ? <Preview>{preview}</Preview> : null}
      <Body style={{ margin: 0, padding: 0, backgroundColor: colors.page, color: colors.text, fontFamily: EMAIL.font }}>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ backgroundColor: colors.page }}>
          <tbody>
            <tr>
              <td className="lit-outer" align="center" style={{ padding: "16px 8px" }}>
                <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ maxWidth: "640px", margin: "0 auto", border: `1px solid ${colors.edge}`, borderRadius: "24px", borderCollapse: "separate" }}>
                  <tbody>
                    <tr>
                      <td className="lit-page" align="left" style={{ padding: "28px 32px" }}>
                        <Header brandLogo={brandLogo} />
                        <div style={{ margin: "26px 0 22px 0", textAlign: "center" }}>
                          <div style={{ fontFamily: EMAIL.font, fontSize: "12px", lineHeight: "18px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: colors.text }}>{eyebrow ?? EMAIL_DESIGNS[design]}</div>
                          <h1 className={hasCompanyName(title) ? "lit-title lit-title-name" : "lit-title"} style={{ margin: "6px 0 0 0", fontFamily: EMAIL.titleFont, fontSize: "24px", lineHeight: "32px", fontWeight: 700, color: colors.text, overflowWrap: "anywhere" }}>{title}</h1>
                          <div style={{ width: "64px", height: "3px", margin: "14px auto 0 auto", borderRadius: "3px", backgroundColor: colors.sky, fontSize: "1px", lineHeight: "3px" }}>&nbsp;</div>
                          {intro ? <div style={{ margin: "14px auto 0 auto", maxWidth: "470px", fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "24px", color: colors.text }}>{intro}</div> : null}
                        </div>
                        {facts?.length ? <Facts facts={facts} /> : null}
                        {all.filter((child) => !isFooter(child))}
                        {action ? <EmailButton href={action.href}>{action.label}</EmailButton> : null}
                        {note ? <div style={{ margin: "18px 0 0 0", fontFamily: EMAIL.font, fontSize: "13px", lineHeight: "21px", color: colors.text, textAlign: "center" }}>{note}</div> : null}
                      </td>
                    </tr>
                    <tr>
                      <td {...{ bgcolor: "#F8FAFC" }} className="lit-foot" align="center" style={{ padding: "26px 28px", backgroundColor: "#F8FAFC", borderTop: "1px solid #DFE7EF", borderRadius: "0 0 23px 23px" }}>{all.find(isFooter) ?? <EmailFooter />}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </Body>
    </Html>
  );
}

export default EmailLayout;
