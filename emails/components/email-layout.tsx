import { Body, Head, Html, Preview } from "@react-email/components";
import * as React from "react";
import { hasCompanyName } from "@/lib/brand-name";
import { EmailButton } from "./email-button";
import { EMAIL_DESIGNS, type EmailBrandLogo, type EmailDesign } from "./email-design";
import { EmailFooter } from "./email-footer";
import { FRAMES, FRAME_CSS } from "./email-frames";
import { fontFaces, LOOK_OF, LOOKS } from "./email-looks";
import { EMAIL } from "./email-styles";

export interface EmailFact {
  label: string;
  value: React.ReactNode;
}

export interface EmailLayoutProps {
  children: React.ReactNode;
  /** The line that the inbox shows after the subject. */
  preview?: string;
  /** What the email is about. This also chooses between LIT Template Two, Three and Four. */
  design?: EmailDesign;
  brandLogo?: EmailBrandLogo;
  /** A few words above the title. */
  eyebrow?: string;
  title: React.ReactNode;
  /** One sentence below the title. */
  intro?: React.ReactNode;
  /** The main facts, two in a row. */
  facts?: EmailFact[];
  /** A short addition at the end. */
  note?: React.ReactNode;
  /** The button at the end, for templates without a button of their own. */
  action?: { label: string; href: string };
}

const { colors } = EMAIL;

/** Small boxes with one fact each, two in a row; on a phone one below the other. */
function Facts({ facts }: { facts: EmailFact[] }) {
  const rows = Array.from({ length: Math.ceil(facts.length / 2) }, (_, i) => facts.slice(i * 2, i * 2 + 2));
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "0 0 16px 0" }}>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r}>
            {row.map((fact, i) => (
              <td key={i} className="lit-fact" width={row.length === 2 ? "50%" : "100%"} colSpan={row.length === 2 ? 1 : 2} style={{ padding: row.length === 1 ? "4px 0" : i ? "4px 0 4px 4px" : "4px 4px 4px 0", verticalAlign: "top" }}>
                <table role="presentation" className="lit-box" width="100%" cellPadding={0} cellSpacing={0} style={{ backgroundColor: colors.step, borderRadius: "14px", borderCollapse: "separate" }}>
                  <tbody>
                    <tr>
                      <td align="center" {...{ bgcolor: colors.step }} style={{ padding: "13px 12px 12px 12px", borderRadius: "14px", textAlign: "center" }}>
                        <div style={{ fontFamily: EMAIL.titleFont, fontSize: hasCompanyName(fact.value) ? "15px" : "20px", lineHeight: "25px", color: colors.strong, wordBreak: "break-word", overflowWrap: "anywhere" }}>{fact.value}</div>
                        <div style={{ marginTop: "3px", fontFamily: EMAIL.font, fontSize: "12px", lineHeight: "17px", color: colors.text }}>{fact.label}</div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The one entrance for all company emails. The kind of email chooses the design (LIT Template Two, Three or Four). Everything
 * is a table with plain colours behind the text, so that it can be read in Gmail, Outlook and Apple Mail, on phones, and
 * with pictures switched off.
 */
export function EmailLayout({ children, preview, design = "transactional", brandLogo = "lit", eyebrow, title, intro, facts, note, action }: EmailLayoutProps) {
  const all = React.Children.toArray(children);
  const isFooter = (child: React.ReactNode) => React.isValidElement(child) && child.type === EmailFooter;
  const look = LOOK_OF[design];
  const Frame = FRAMES[look];
  const body = (
    <>
      {facts?.length ? <Facts facts={facts} /> : null}
      {all.filter((child) => !isFooter(child))}
      {action ? <EmailButton href={action.href}>{action.label}</EmailButton> : null}
      {note ? <div style={{ margin: "18px 0 0 0", fontFamily: EMAIL.font, fontSize: "13px", lineHeight: "21px", color: colors.text, textAlign: "center" }}>{note}</div> : null}
    </>
  );
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light only" />
        <meta name="x-apple-disable-message-reformatting" />
        <meta name="format-detection" content="telephone=no,address=no,email=no,date=no" />
        <style>{`${fontFaces(look)}
          :root { color-scheme: light only; }
          img { max-width: 100%; border: 0; }
          @media only screen and (max-width: 560px) {
            .lit-row { display: block !important; width: auto !important; }
            .lit-row { padding-bottom: 6px !important; }
            .lit-value { padding-top: 0 !important; border-top: 0 !important; }
            .lit-fact { display: block !important; width: auto !important; padding: 4px 0 !important; }
          }${FRAME_CSS}
        `}</style>
      </Head>
      {preview ? <Preview>{preview}</Preview> : null}
      <Body style={{ margin: 0, padding: 0, backgroundColor: LOOKS[look].ground, color: colors.text, fontFamily: EMAIL.font }}>
        <div data-look={look}>
          <Frame design={design} brandLogo={brandLogo} eyebrow={eyebrow ?? EMAIL_DESIGNS[design]} title={title} intro={intro} body={body} footer={all.some(isFooter) ? all.filter(isFooter) : <EmailFooter />} />
        </div>
      </Body>
    </Html>
  );
}

export default EmailLayout;
