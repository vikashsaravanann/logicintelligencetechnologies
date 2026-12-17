import { Body, Container, Head, Html, Img, Link, Preview, Section, Text } from "@react-email/components";
import * as React from "react";
import { COMPANY } from "@/config/company";
import { WebsiteEmailFooter, type EmailBrandLogo } from "../components/WebsiteEmailFooter";

const ASSET = `${COMPANY.websiteUrl}/email-assets`;

export const TEMPLATE_A = {
  backdrop: "#FFFFFF",
  sheetBg: "#FFFFFF",
  accent: "#0A0A0C",
  yellowCard: "#FEF9E7",
  starburst: "#E0F2FE",
  ink: "#0A0A0C",
  bodyInk: "#2E2E2E",
  mutedInk: "#555555",
  fontSerif: "'Playfair Display', 'Cormorant Garamond', Georgia, 'Times New Roman', serif",
  fontSans: "'Inter', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif",
  assets: {
    litLogo: `${ASSET}/logos/lit-logo.png`,
    logicSiLogo: `${ASSET}/logos/logic-si-logo.png`,
    starburst: `${ASSET}/template-a/starburst-yellow.png`,
    curlDivider: `${ASSET}/template-a/curl-divider.png`,
    sparkleCoral: `${ASSET}/template-a/sparkle-coral.png`,
    menuCircle: `${ASSET}/template-a/menu-circle.png`,
    heroWorkspace: `${ASSET}/template-a/hero-workspace.jpg`,
    cardBuild: `${ASSET}/template-a/card-build.jpg`,
    cardAi: `${ASSET}/template-a/card-ai.jpg`,
    closingDesk: `${ASSET}/template-a/closing-desk.jpg`,
  },
} as const;

export function getLogoForBrand(brandLogo: EmailBrandLogo): { src: string; alt: string; title: string } {
  return brandLogo === "logic-si"
    ? {
        src: TEMPLATE_A.assets.logicSiLogo,
        alt: "Logic Super Intelligence",
        title: "Logic Super Intelligence",
      }
    : {
        src: TEMPLATE_A.assets.litLogo,
        alt: COMPANY.legalName,
        title: COMPANY.legalName,
      };
}

/**
 * Exact IMG_7350 Coral & Cream Editorial Frame.
 * Coral outer backdrop (#E26045) + yellow starburst accent + crisp #FFFFFF 600px sheet.
 */
export function TemplateAShell({
  preview,
  brandLogo = "lit",
  headerHref,
  eyebrow,
  heroTitle,
  heroPhoto,
  heroCaption,
  photoOverlayTitle,
  photoOverlaySubtitle,
  photoOverlayCopy,
  photoOverlayCtaLabel,
  photoOverlayCtaHref,
  children,
  footerProps,
}: {
  preview?: string;
  brandLogo?: EmailBrandLogo;
  headerHref?: string;
  eyebrow?: string;
  heroTitle?: string;
  heroPhoto?: string;
  heroCaption?: string;
  photoOverlayTitle?: string;
  photoOverlaySubtitle?: string;
  photoOverlayCopy?: string;
  photoOverlayCtaLabel?: string;
  photoOverlayCtaHref?: string;
  children: React.ReactNode;
  footerProps?: React.ComponentProps<typeof WebsiteEmailFooter>;
}) {
  const logo = getLogoForBrand(brandLogo);

  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <meta name="x-apple-disable-message-reformatting" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400&display=swap"
        />
        <style>{`
          body, table, td, p, a { font-family: ${TEMPLATE_A.fontSans}; box-sizing: border-box; }
          h1, h2, .lit-a-serif { font-family: ${TEMPLATE_A.fontSerif}; }
          img { max-width: 100%; border: 0; outline: none; text-decoration: none; }
          @keyframes litFadeSlide {
            from { opacity: 0.9; transform: translateY(4px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .lit-a-motion { animation: litFadeSlide 0.5s ease-out both; }
          .lit-a-pill { transition: opacity 0.2s ease; }
          .lit-a-pill:hover { opacity: 0.9; }
          @media (prefers-color-scheme: dark) {
            .lit-a-overlay-ink { color: #FFFFFF !important; }
          }
          @media only screen and (max-width: 599px) {
            .lit-a-canvas { padding: 10px 4px !important; }
            .lit-a-hero-title { font-size: 28px !important; line-height: 33px !important; }
            .lit-a-pad { padding-left: 16px !important; padding-right: 16px !important; }
            .lit-footer-col { display: block !important; width: 100% !important; text-align: center !important; padding: 0 0 14px 0 !important; }
            .lit-footer-col table { margin-left: auto !important; margin-right: auto !important; }
          }
        `}</style>
      </Head>
      {preview ? <Preview>{preview}</Preview> : null}
      <Body
        className="lit-a-canvas"
        style={{
          margin: 0,
          padding: "8px 0",
          backgroundColor: "#FFFFFF",
          fontFamily: TEMPLATE_A.fontSans,
        }}
      >
        <Container
          style={{
            maxWidth: "640px",
            width: "100%",
            margin: "0 auto",
            backgroundColor: "#FFFFFF",
            borderRadius: "24px",
            border: "1px solid #E5E7EB",
            overflow: "hidden",
          }}
        >
          {/* Top Starburst + Brand Header Row */}
          <Section style={{ padding: "18px 24px 10px 24px", backgroundColor: "#FFFFFF" }}>
            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
              <tbody>
                <tr>
                  <td align="left" style={{ verticalAlign: "middle" }}>
                    <Link href={headerHref || COMPANY.websiteUrl} style={{ textDecoration: "none" }}>
                      <table role="presentation" cellPadding={0} cellSpacing={0}>
                        <tbody>
                          <tr>
                            <td style={{ verticalAlign: "middle", paddingRight: "10px" }}>
                              <Img
                                src={logo.src}
                                alt={logo.alt}
                                width={34}
                                height={34}
                                style={{ display: "block", width: "34px", height: "34px", borderRadius: "17px" }}
                              />
                            </td>
                            <td style={{ verticalAlign: "middle" }}>
                              <span
                                style={{
                                  fontFamily: TEMPLATE_A.fontSerif,
                                  fontSize: "14px",
                                  fontWeight: 600,
                                  color: TEMPLATE_A.ink,
                                  letterSpacing: "0.02em",
                                }}
                              >
                                {logo.title}
                              </span>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </Link>
                  </td>
                  <td align="right" style={{ verticalAlign: "middle" }}>
                    <Link href={headerHref || `${COMPANY.websiteUrl}/logic`} style={{ textDecoration: "none" }}>
                      <Img
                        src={TEMPLATE_A.assets.menuCircle}
                        alt="Open Workspace"
                        width={36}
                        height={36}
                        style={{ display: "inline-block", width: "36px", height: "36px", borderRadius: "18px" }}
                      />
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </Section>

          {/* Hero Block */}
          {heroTitle ? (
            <Section className="lit-a-pad lit-a-motion" style={{ padding: "10px 28px 18px 28px", textAlign: "center", backgroundColor: "#FFFFFF" }}>
              {eyebrow ? (
                <Text
                  style={{
                    margin: "0 0 8px 0",
                    fontSize: "11px",
                    fontWeight: 500,
                    letterSpacing: "0.04em",
                    color: TEMPLATE_A.mutedInk,
                    textAlign: "center",
                  }}
                >
                  {eyebrow}
                </Text>
              ) : null}
              <Text
                className="lit-a-serif lit-a-hero-title"
                style={{
                  margin: "0 0 12px 0",
                  fontFamily: TEMPLATE_A.fontSerif,
                  fontSize: "35px",
                  lineHeight: "40px",
                  fontWeight: 400,
                  color: TEMPLATE_A.ink,
                  textAlign: "center",
                }}
              >
                {heroTitle}
              </Text>
              <Img
                src={TEMPLATE_A.assets.curlDivider}
                alt=""
                width={440}
                style={{ display: "block", margin: "0 auto 18px auto", width: "100%", maxWidth: "440px", height: "auto" }}
              />
              {heroPhoto ? (
                <Img
                  src={heroPhoto}
                  alt={heroTitle}
                  width={440}
                  style={{
                    display: "block",
                    margin: "0 auto 14px auto",
                    width: "100%",
                    maxWidth: "440px",
                    height: "auto",
                    borderRadius: "16px",
                  }}
                />
              ) : null}
              {heroCaption ? (
                <Text
                  style={{
                    margin: "0 auto",
                    maxWidth: "440px",
                    fontSize: "13.5px",
                    lineHeight: "22px",
                    color: TEMPLATE_A.bodyInk,
                    textAlign: "center",
                  }}
                >
                  {heroCaption}
                </Text>
              ) : null}
            </Section>
          ) : null}

          {/* Main Dynamic Content */}
          <Section className="lit-a-pad" style={{ padding: "8px 28px 20px 28px", backgroundColor: "#FFFFFF" }}>
            {children}
          </Section>

          {/* Signature Full-Bleed Coral/Photo Overlay Block */}
          {photoOverlayTitle ? (
            <Section style={{ backgroundColor: "#241916", padding: 0 }}>
              <table
                role="presentation"
                width="100%"
                cellPadding={0}
                cellSpacing={0}
                style={{
                  backgroundImage: `linear-gradient(180deg, rgba(18,14,12,0.44) 0%, rgba(18,14,12,0.64) 100%), url(${TEMPLATE_A.assets.cardAi})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  backgroundColor: "#241916",
                }}
              >
                <tbody>
                  <tr>
                    <td align="center" style={{ padding: "34px 26px", textAlign: "center" }}>
                      <Text
                        className="lit-a-serif lit-a-overlay-ink"
                        style={{
                          margin: "0 0 6px 0",
                          fontFamily: TEMPLATE_A.fontSerif,
                          fontSize: "27px",
                          lineHeight: "32px",
                          color: "#FFFFFF",
                        }}
                      >
                        {photoOverlayTitle}
                      </Text>
                      {photoOverlaySubtitle ? (
                        <Text
                          className="lit-a-overlay-ink"
                          style={{
                            margin: "0 0 10px 0",
                            fontSize: "13px",
                            fontWeight: 600,
                            color: "#BAE6FD",
                          }}
                        >
                          {photoOverlaySubtitle}
                        </Text>
                      ) : null}
                      {photoOverlayCopy ? (
                        <Text
                          className="lit-a-overlay-ink"
                          style={{
                            margin: "0 auto 18px auto",
                            maxWidth: "400px",
                            fontSize: "12.5px",
                            lineHeight: "19px",
                            color: "#F3F3F3",
                          }}
                        >
                          {photoOverlayCopy}
                        </Text>
                      ) : null}
                      {photoOverlayCtaLabel && photoOverlayCtaHref ? (
                        <Link
                          href={photoOverlayCtaHref}
                          className="lit-a-pill"
                          style={{
                            display: "inline-block",
                            backgroundColor: "#FFFFFF",
                            color: "#1A1A1A",
                            fontSize: "10.5px",
                            fontWeight: 700,
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            padding: "11px 24px",
                            borderRadius: "999px",
                            textDecoration: "none",
                          }}
                        >
                          {photoOverlayCtaLabel}
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                </tbody>
              </table>
            </Section>
          ) : null}

          {/* Workspace Transition Block */}
          <Section style={{ padding: "22px 28px 18px 28px", textAlign: "center", backgroundColor: "#FFFFFF" }}>
            <table role="presentation" cellPadding={0} cellSpacing={0} align="center" style={{ margin: "0 auto" }}>
              <tbody>
                <tr>
                  <td style={{ paddingRight: "8px", verticalAlign: "middle" }}>
                    <Img
                      src={TEMPLATE_A.assets.starburst}
                      alt=""
                      width={22}
                      height={22}
                      style={{ display: "block", width: "22px", height: "22px" }}
                    />
                  </td>
                  <td style={{ verticalAlign: "middle" }}>
                    <span
                      className="lit-a-serif"
                      style={{
                        fontFamily: TEMPLATE_A.fontSerif,
                        fontSize: "24px",
                        lineHeight: "28px",
                        color: TEMPLATE_A.ink,
                      }}
                    >
                      Workspace
                    </span>
                  </td>
                  <td style={{ paddingLeft: "8px", verticalAlign: "middle" }}>
                    <Img
                      src={TEMPLATE_A.assets.sparkleCoral}
                      alt=""
                      width={16}
                      height={16}
                      style={{ display: "block", width: "16px", height: "16px" }}
                    />
                  </td>
                </tr>
              </tbody>
            </table>
            <Text style={{ margin: "6px 0 0 0", fontSize: "11.5px", color: TEMPLATE_A.mutedInk }}>
              Engineered in Coimbatore · Multimodal AI &amp; Production Systems
            </Text>
          </Section>

          {/* Exact Website Footer Replicated */}
          <WebsiteEmailFooter template="A" {...footerProps} />
        </Container>
      </Body>
    </Html>
  );
}

/** Stacked Cream & Coral Highlight Card (#FEF1A8 layered over #E26045 border plate). */
export function TemplateAHighlightCard({
  headingAbove,
  cardTitle,
  children,
  accentWordLeft,
  accentWordRight,
}: {
  headingAbove?: string;
  cardTitle: string;
  children: React.ReactNode;
  accentWordLeft?: string;
  accentWordRight?: string;
}) {
  return (
    <div style={{ margin: "18px 0 22px 0", textAlign: "center" }}>
      {headingAbove ? (
        <Text
          className="lit-a-serif"
          style={{
            margin: "0 0 12px 0",
            fontFamily: TEMPLATE_A.fontSerif,
            fontSize: "28px",
            lineHeight: "34px",
            color: TEMPLATE_A.ink,
            textAlign: "center",
          }}
        >
          {headingAbove}
        </Text>
      ) : null}
      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{ maxWidth: "430px", margin: "0 auto", backgroundColor: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: "20px" }}
      >
        <tbody>
          <tr>
            <td
              style={{
                backgroundColor: "#F8FAFC",
                borderRadius: "20px",
                padding: "20px 22px",
                textAlign: "center",
              }}
            >
              <Img
                src={TEMPLATE_A.assets.sparkleCoral}
                alt=""
                width={18}
                height={18}
                style={{ display: "block", margin: "0 auto 8px auto", width: "18px", height: "18px" }}
              />
              <Text
                className="lit-a-serif"
                style={{
                  margin: "0 0 8px 0",
                  fontFamily: TEMPLATE_A.fontSerif,
                  fontSize: "21px",
                  lineHeight: "26px",
                  color: TEMPLATE_A.ink,
                }}
              >
                {cardTitle}
              </Text>
              <div style={{ fontSize: "13px", lineHeight: "20px", color: TEMPLATE_A.bodyInk, textAlign: "left" }}>
                {children}
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      {accentWordLeft || accentWordRight ? (
        <table role="presentation" cellPadding={0} cellSpacing={0} align="center" style={{ margin: "12px auto 0 auto" }}>
          <tbody>
            <tr>
              <td
                className="lit-a-serif"
                style={{ fontFamily: TEMPLATE_A.fontSerif, fontSize: "24px", color: TEMPLATE_A.ink, verticalAlign: "middle" }}
              >
                {accentWordLeft}
              </td>
              <td style={{ padding: "0 6px", verticalAlign: "middle" }}>
                <Img src={TEMPLATE_A.assets.sparkleCoral} alt="" width={16} height={16} style={{ display: "block", width: "16px", height: "16px" }} />
              </td>
              <td
                className="lit-a-serif"
                style={{ fontFamily: TEMPLATE_A.fontSerif, fontSize: "24px", color: TEMPLATE_A.ink, verticalAlign: "middle" }}
              >
                {accentWordRight}
              </td>
            </tr>
          </tbody>
        </table>
      ) : null}
    </div>
  );
}
