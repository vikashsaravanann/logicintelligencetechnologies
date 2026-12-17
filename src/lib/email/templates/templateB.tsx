import { Body, Container, Head, Html, Img, Link, Preview, Section, Text } from "@react-email/components";
import * as React from "react";
import { COMPANY } from "@/config/company";
import { WebsiteEmailFooter, type EmailBrandLogo } from "../components/WebsiteEmailFooter";
import { getLogoForBrand } from "./templateA";

const ASSET = `${COMPANY.websiteUrl}/email-assets`;

export const TEMPLATE_B = {
  backdrop: "#F5D5D9",
  navBg: "#F6DCE0",
  ivoryBg: "#FAF7F3",
  envelopeBg: "#F2CBD1",
  espressoBg: "#3B251B",
  espressoText: "#F5EDE4",
  ink: "#3B251B",
  divider: "#D8C7C9",
  pillIvory: "#FAF6F1",
  pillBlush: "#F3CFD5",
  fontCondensed: "'Oswald', 'Bebas Neue', 'Arial Narrow', Arial, sans-serif",
  fontScript: "'Great Vibes', 'Alex Brush', 'Cormorant Garamond', Georgia, cursive",
  fontSans: "'Inter', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif",
  assets: {
    polkaTile: `${ASSET}/template-b/polka-tile.png`,
    heroPortrait: `${ASSET}/template-b/hero-portrait.jpg`,
    scallopDivider: `${ASSET}/template-b/scallop-divider.png`,
    espressoStripe: `${ASSET}/template-b/espresso-stripe.png`,
    strip1: `${ASSET}/template-b/strip-1.jpg`,
    strip2: `${ASSET}/template-b/strip-2.jpg`,
    strip3: `${ASSET}/template-b/strip-3.jpg`,
  },
} as const;

export interface TemplateBEnvelopeSlipRow {
  leftLabel: string;
  leftValue: string;
  rightLabel: string;
  rightValue: string;
}

export interface TemplateBEspressoRow {
  num: string;
  text: string;
  href?: string;
}

/**
 * Exact IMG_7351 Blush, Ivory & Espresso Luxury Layout.
 * Soft blush dotted frame + 1px #3B251B border + portrait hero + PNG scalloped transition
 * + #FAF7F3 Ivory Editorial/Envelope Slip + #3B251B Espresso numbered rows & CONTACTS.
 */
export function TemplateBShell({
  preview,
  brandLogo = "lit",
  heroHeadline,
  heroScriptLine,
  heroCtaLabel,
  heroCtaHref,
  sectionScriptHeading,
  envelopeSlip,
  envelopeFootnote,
  showThreeTileStrip = true,
  espressoScriptHeading = "Key Details",
  espressoRows,
  children,
  footerProps,
}: {
  preview?: string;
  brandLogo?: EmailBrandLogo;
  heroHeadline: string;
  heroScriptLine?: string;
  heroCtaLabel?: string;
  heroCtaHref?: string;
  sectionScriptHeading?: string;
  envelopeSlip?: { title: string; rows: TemplateBEnvelopeSlipRow[] };
  envelopeFootnote?: string;
  showThreeTileStrip?: boolean;
  espressoScriptHeading?: string;
  espressoRows?: TemplateBEspressoRow[];
  children: React.ReactNode;
  footerProps?: React.ComponentProps<typeof WebsiteEmailFooter>;
}) {
  const logo = getLogoForBrand(brandLogo);

  const defaultRows: TemplateBEspressoRow[] = espressoRows?.length
    ? espressoRows
    : [
        { num: "(01)", text: "OPEN YOUR SECURE ACCOUNT & PORTAL", href: `${COMPANY.websiteUrl}/logic` },
        { num: "(02)", text: "REVIEW PRICING, AGREEMENTS & DOCS", href: `${COMPANY.websiteUrl}/docs` },
        { num: "(03)", text: "CONTACT OUR COIMBATORE ENGINEERING DESK", href: `${COMPANY.websiteUrl}/support` },
      ];

  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <meta name="x-apple-disable-message-reformatting" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Inter:wght@400;500;600;700&family=Oswald:wght@400;500;600&display=swap"
        />
        <style>{`
          body, table, td, p, a { font-family: ${TEMPLATE_B.fontSans}; box-sizing: border-box; }
          img { max-width: 100%; border: 0; outline: none; text-decoration: none; }
          @keyframes litSoftReveal {
            from { opacity: 0.92; transform: translateY(3px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .lit-b-motion { animation: litSoftReveal 0.45s ease-out both; }
          @media (prefers-color-scheme: dark) {
            .lit-b-hero-ink { color: #FFFFFF !important; }
            .lit-b-espresso-ink { color: #F5EDE4 !important; }
          }
          @media only screen and (max-width: 599px) {
            .lit-b-canvas { padding: 10px 4px !important; }
            .lit-b-pad { padding-left: 14px !important; padding-right: 14px !important; }
            .lit-b-h1 { font-size: 24px !important; line-height: 28px !important; }
            .lit-b-header-cell { display: block !important; width: 100% !important; text-align: center !important; padding: 3px 0 !important; }
            .lit-b-header-logo { margin: 0 auto !important; }
            .lit-b-nav-cell { font-size: 10px !important; }
            .lit-b-cta-cell { display: block !important; width: 100% !important; padding: 0 0 8px 0 !important; text-align: center !important; }
            .lit-footer-col { display: block !important; width: 100% !important; text-align: center !important; padding: 0 0 14px 0 !important; }
            .lit-footer-col table { margin-left: auto !important; margin-right: auto !important; }
          }
        `}</style>
      </Head>
      {preview ? <Preview>{preview}</Preview> : null}
      <Body
        className="lit-b-canvas"
        style={{
          margin: 0,
          padding: "24px 12px",
          backgroundColor: TEMPLATE_B.backdrop,
          backgroundImage: `url(${TEMPLATE_B.assets.polkaTile})`,
          fontFamily: TEMPLATE_B.fontSans,
        }}
      >
        <Container
          style={{
            maxWidth: "600px",
            width: "100%",
            margin: "0 auto",
            border: `1px solid ${TEMPLATE_B.espressoBg}`,
            backgroundColor: TEMPLATE_B.ivoryBg,
            overflow: "hidden",
          }}
        >
          {/* Top Blush Utility Header Strip */}
          <Section
            style={{
              backgroundColor: TEMPLATE_B.navBg,
              borderBottom: `1px solid ${TEMPLATE_B.espressoBg}`,
              padding: "10px 18px",
            }}
          >
            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
              <tbody>
                <tr>
                  <td align="left" className="lit-b-header-cell" style={{ verticalAlign: "middle" }}>
                    <Link href={COMPANY.websiteUrl} style={{ textDecoration: "none", color: TEMPLATE_B.ink }}>
                      <table role="presentation" cellPadding={0} cellSpacing={0} className="lit-b-header-logo">
                        <tbody>
                          <tr>
                            <td style={{ paddingRight: "8px", verticalAlign: "middle" }}>
                              <Img
                                src={logo.src}
                                alt={logo.alt}
                                width={24}
                                height={24}
                                style={{ display: "block", width: "24px", height: "24px", borderRadius: "12px" }}
                              />
                            </td>
                            <td style={{ verticalAlign: "middle" }}>
                              <span style={{ fontSize: "11px", fontWeight: 700, color: TEMPLATE_B.ink, letterSpacing: "0.02em" }}>
                                {logo.title}
                              </span>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </Link>
                  </td>
                  <td align="right" className="lit-b-header-cell lit-b-nav-cell" style={{ verticalAlign: "middle", fontSize: "10.5px", color: TEMPLATE_B.ink }}>
                    <Link href={`${COMPANY.websiteUrl}/logic`} style={{ color: TEMPLATE_B.ink, textDecoration: "none", marginRight: "10px" }}>Overview</Link>
                    <Link href={`${COMPANY.websiteUrl}/pricing`} style={{ color: TEMPLATE_B.ink, textDecoration: "none", marginRight: "10px" }}>Platform</Link>
                    <Link href={`${COMPANY.websiteUrl}/docs`} style={{ color: TEMPLATE_B.ink, textDecoration: "none", marginRight: "10px" }}>Docs</Link>
                    <Link href={`${COMPANY.websiteUrl}/contact`} style={{ color: TEMPLATE_B.ink, textDecoration: "none" }}>Contact</Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </Section>

          {/* Hero Portrait Banner */}
          <Section style={{ padding: 0, backgroundColor: "#2A1B14" }}>
            <table
              role="presentation"
              width="100%"
              cellPadding={0}
              cellSpacing={0}
              style={{
                backgroundImage: `linear-gradient(180deg, rgba(28,17,13,0.48) 0%, rgba(28,17,13,0.34) 55%, rgba(28,17,13,0.68) 100%), url(${TEMPLATE_B.assets.heroPortrait})`,
                backgroundSize: "cover",
                backgroundPosition: "center top",
                backgroundColor: "#2A1B14",
              }}
            >
              <tbody>
                <tr>
                  <td align="center" style={{ padding: "28px 24px 24px 24px", textAlign: "center" }}>
                    <Text
                      className="lit-b-h1 lit-b-hero-ink"
                      style={{
                        margin: "0",
                        fontFamily: TEMPLATE_B.fontCondensed,
                        fontSize: "31px",
                        lineHeight: "34px",
                        fontWeight: 500,
                        letterSpacing: "0.04em",
                        textTransform: "uppercase",
                        color: "#FFFFFF",
                        textAlign: "center",
                      }}
                    >
                      {heroHeadline}
                    </Text>
                    {heroScriptLine ? (
                      <Text
                        className="lit-b-hero-ink"
                        style={{
                          margin: "-4px 0 92px 0",
                          fontFamily: TEMPLATE_B.fontScript,
                          fontSize: "29px",
                          lineHeight: "32px",
                          fontStyle: "italic",
                          color: "#FFFFFF",
                          textAlign: "center",
                        }}
                      >
                        {heroScriptLine}
                      </Text>
                    ) : (
                      <div style={{ height: "78px" }} />
                    )}
                    <Text
                      style={{
                        margin: "0 0 12px 0",
                        fontSize: "10.5px",
                        letterSpacing: "0.06em",
                        color: "#F5EDE4",
                        textAlign: "center",
                      }}
                    >
                      ( {brandLogo === "logic-si" ? "logic.super.intelligence" : "logicintelligencetechnologies.in"} )
                    </Text>
                    {heroCtaLabel && heroCtaHref ? (
                      <Link
                        href={heroCtaHref}
                        style={{
                          display: "inline-block",
                          backgroundColor: TEMPLATE_B.pillIvory,
                          color: TEMPLATE_B.ink,
                          fontSize: "11px",
                          fontWeight: 700,
                          letterSpacing: "0.07em",
                          textTransform: "uppercase",
                          padding: "12px 34px",
                          borderRadius: "999px",
                          textDecoration: "none",
                        }}
                      >
                        {heroCtaLabel}
                      </Link>
                    ) : null}
                  </td>
                </tr>
              </tbody>
            </table>
          </Section>

          {/* Seamless Scalloped Divider */}
          <Img
            src={TEMPLATE_B.assets.scallopDivider}
            alt=""
            width={600}
            style={{ display: "block", width: "100%", height: "auto" }}
          />

          {/* Warm Ivory Editorial & Envelope Card Band */}
          <Section className="lit-b-pad lit-b-motion" style={{ backgroundColor: TEMPLATE_B.ivoryBg, padding: "22px 28px 26px 28px" }}>
            {sectionScriptHeading ? (
              <Text
                style={{
                  margin: "0 0 12px 0",
                  fontFamily: TEMPLATE_B.fontScript,
                  fontSize: "30px",
                  lineHeight: "34px",
                  color: TEMPLATE_B.ink,
                  textAlign: "center",
                }}
              >
                {sectionScriptHeading}
              </Text>
            ) : null}

            <div style={{ color: TEMPLATE_B.ink, fontSize: "13px", lineHeight: "21px" }}>
              {children}
            </div>

            {/* Signature Blush Envelope Card w/ Tucked 2-Column White Slip */}
            {envelopeSlip ? (
              <div style={{ margin: "20px auto 6px auto", maxWidth: "400px" }}>
                <table
                  role="presentation"
                  width="100%"
                  cellPadding={0}
                  cellSpacing={0}
                  style={{
                    backgroundColor: "#FFFFFF",
                    border: `1px solid ${TEMPLATE_B.divider}`,
                    borderRadius: "10px 10px 0 0",
                  }}
                >
                  <tbody>
                    <tr>
                      <td colSpan={2} align="center" style={{ padding: "14px 14px 8px 14px" }}>
                        <Text
                          style={{
                            margin: 0,
                            fontSize: "11px",
                            fontWeight: 700,
                            letterSpacing: "0.06em",
                            textTransform: "uppercase",
                            color: TEMPLATE_B.ink,
                          }}
                        >
                          {envelopeSlip.title}
                        </Text>
                      </td>
                    </tr>
                    {envelopeSlip.rows.map((r, i) => (
                      <tr key={i}>
                        <td
                          width="50%"
                          align="center"
                          style={{
                            padding: "8px 10px 12px 10px",
                            borderRight: `1px solid ${TEMPLATE_B.divider}`,
                            verticalAlign: "top",
                          }}
                        >
                          <div style={{ fontSize: "10px", color: "#6B4E42", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                            {r.leftLabel}
                          </div>
                          <div style={{ fontSize: "12.5px", fontWeight: 700, color: TEMPLATE_B.ink, marginTop: "2px", wordBreak: "break-word" }}>
                            {r.leftValue}
                          </div>
                        </td>
                        <td width="50%" align="center" style={{ padding: "8px 10px 12px 10px", verticalAlign: "top" }}>
                          <div style={{ fontSize: "10px", color: "#6B4E42", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                            {r.rightLabel}
                          </div>
                          <div style={{ fontSize: "12.5px", fontWeight: 700, color: TEMPLATE_B.ink, marginTop: "2px", wordBreak: "break-word" }}>
                            {r.rightValue}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <table
                  role="presentation"
                  width="100%"
                  cellPadding={0}
                  cellSpacing={0}
                  style={{
                    backgroundColor: TEMPLATE_B.envelopeBg,
                    borderRadius: "0 0 8px 8px",
                    borderTop: `2px solid ${TEMPLATE_B.divider}`,
                  }}
                >
                  <tbody>
                    <tr>
                      <td align="center" style={{ padding: "18px 16px", fontSize: "11px", color: TEMPLATE_B.ink, letterSpacing: "0.08em", fontWeight: 600 }}>
                        &larr; &nbsp; VERIFIED RECORD &nbsp; &rarr;
                      </td>
                    </tr>
                  </tbody>
                </table>
                {envelopeFootnote ? (
                  <Text style={{ margin: "10px 0 0 0", fontSize: "10.5px", lineHeight: "15px", color: "#6B4E42", textAlign: "center" }}>
                    *{envelopeFootnote}
                  </Text>
                ) : null}
              </div>
            ) : null}
          </Section>

          {/* Deep Espresso Band w/ Numbered Rows & 3-Tile Strip */}
          <Section
            style={{
              backgroundColor: TEMPLATE_B.espressoBg,
              backgroundImage: `url(${TEMPLATE_B.assets.espressoStripe})`,
              padding: "24px 24px 24px 24px",
              color: TEMPLATE_B.espressoText,
            }}
          >
            <Text
              className="lit-b-espresso-ink"
              style={{
                margin: "0 0 16px 0",
                fontFamily: TEMPLATE_B.fontScript,
                fontSize: "28px",
                lineHeight: "32px",
                color: "#F9F3EC",
                textAlign: "center",
              }}
            >
              {espressoScriptHeading}
            </Text>

            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "0 0 18px 0" }}>
              <tbody>
                {defaultRows.map((row) => (
                  <tr key={row.num}>
                    <td
                      width="38"
                      style={{
                        padding: "9px 6px 9px 0",
                        borderBottom: "1px solid rgba(245,237,228,0.22)",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: TEMPLATE_B.espressoText,
                        verticalAlign: "middle",
                      }}
                    >
                      {row.num}
                    </td>
                    <td
                      style={{
                        padding: "9px 6px",
                        borderBottom: "1px solid rgba(245,237,228,0.22)",
                        fontSize: "11px",
                        letterSpacing: "0.04em",
                        textTransform: "uppercase",
                        color: TEMPLATE_B.espressoText,
                        verticalAlign: "middle",
                      }}
                    >
                      {row.href ? (
                        <Link href={row.href} style={{ color: "#F5EDE4", textDecoration: "none" }}>
                          {row.text}
                        </Link>
                      ) : (
                        row.text
                      )}
                    </td>
                    <td
                      width="20"
                      align="right"
                      style={{
                        padding: "9px 0",
                        borderBottom: "1px solid rgba(245,237,228,0.22)",
                        fontSize: "12px",
                        color: TEMPLATE_B.espressoText,
                        verticalAlign: "middle",
                      }}
                    >
                      &darr;
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {showThreeTileStrip ? (
              <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "0 0 18px 0", tableLayout: "fixed" }}>
                <tbody>
                  <tr>
                    <td width="33.3%" style={{ paddingRight: "4px" }}>
                      <Img src={TEMPLATE_B.assets.strip1} alt="LIT Engineering" width={170} style={{ display: "block", width: "100%", height: "auto" }} />
                    </td>
                    <td width="33.3%" style={{ padding: "0 2px" }}>
                      <Img src={TEMPLATE_B.assets.strip2} alt="LIT Architecture" width={170} style={{ display: "block", width: "100%", height: "auto" }} />
                    </td>
                    <td width="33.3%" style={{ paddingLeft: "4px" }}>
                      <Img src={TEMPLATE_B.assets.strip3} alt="Logic SI" width={170} style={{ display: "block", width: "100%", height: "auto" }} />
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : null}

            <Text
              className="lit-b-espresso-ink"
              style={{
                margin: "0 0 6px 0",
                fontFamily: TEMPLATE_B.fontCondensed,
                fontSize: "20px",
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "#FFFFFF",
                textAlign: "center",
              }}
            >
              CONTACTS
            </Text>
            <Text style={{ margin: "0 0 14px 0", fontSize: "11.5px", lineHeight: "17px", color: TEMPLATE_B.espressoText, textAlign: "center" }}>
              Questions? Reach our engineering &amp; support desk anytime via Portal or WhatsApp.
            </Text>
            <table role="presentation" cellPadding={0} cellSpacing={0} align="center" style={{ margin: "0 auto" }}>
              <tbody>
                <tr>
                  <td className="lit-b-cta-cell" style={{ paddingRight: "8px" }}>
                    <Link
                      href={`${COMPANY.websiteUrl}/logic`}
                      style={{
                        display: "inline-block",
                        backgroundColor: TEMPLATE_B.pillIvory,
                        color: TEMPLATE_B.ink,
                        fontSize: "10.5px",
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        padding: "10px 22px",
                        borderRadius: "999px",
                        textDecoration: "none",
                      }}
                    >
                      OPEN LOGIC SI
                    </Link>
                  </td>
                  <td className="lit-b-cta-cell">
                    <Link
                      href={`${COMPANY.websiteUrl}/support`}
                      style={{
                        display: "inline-block",
                        backgroundColor: TEMPLATE_B.pillBlush,
                        color: TEMPLATE_B.ink,
                        fontSize: "10.5px",
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        padding: "10px 22px",
                        borderRadius: "999px",
                        textDecoration: "none",
                      }}
                    >
                      SUPPORT DESK
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </Section>

          {/* Exact Website Footer Replicated */}
          <WebsiteEmailFooter template="B" {...footerProps} />
        </Container>
      </Body>
    </Html>
  );
}
