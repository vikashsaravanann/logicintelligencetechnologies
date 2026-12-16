import { Html, Head, Body, Container, Preview, Font } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";
import type { EmailDesign } from "./email-design";
import { EmailHeader } from "./email-header";
import { EmailContent, EmailHeroImage } from "./email-content";

interface EmailLayoutProps {
  children: React.ReactNode;
  preview?: string;
  design?: EmailDesign;
}

/**
 * Bright Editorial layout: deep indigo canvas with a 560 px card made of
 * stacked full-width sections (white header → cream content → white product
 * strip → blue footer band). Full width on phones.
 */
/** Picture shown under the first section, by email type (none for codes and security alerts). */
const HERO_BY_DESIGN: Partial<Record<EmailDesign, { file: string; alt: string }>> = {
  documents: { file: "hero-documents.jpg", alt: "Verify any Logic Intelligence Technologies document online" },
  payment: { file: "hero-pricing.jpg", alt: "Logic Intelligence Technologies pricing on a phone" },
  onboarding: { file: "hero-services.jpg", alt: "Logic Intelligence Technologies services on a phone" },
  workspace: { file: "hero-services.jpg", alt: "Logic Intelligence Technologies services on a phone" },
  milestone: { file: "hero-services.jpg", alt: "Logic Intelligence Technologies services on a phone" },
  support: { file: "hero-team.jpg", alt: "The Logic Intelligence Technologies team" },
  welcome: { file: "hero-website.jpg", alt: "The Logic Intelligence Technologies website on a phone" },
  campaign: { file: "hero-website.jpg", alt: "The Logic Intelligence Technologies website on a phone" },
  notification: { file: "hero-website.jpg", alt: "The Logic Intelligence Technologies website on a phone" },
  maintenance: { file: "hero-website.jpg", alt: "The Logic Intelligence Technologies website on a phone" },
  transactional: { file: "hero-website.jpg", alt: "The Logic Intelligence Technologies website on a phone" },
};

function withHero(children: React.ReactNode, design: EmailDesign): React.ReactNode {
  const list = React.Children.toArray(children);
  const hasOwnHero = list.some((c) => React.isValidElement(c) && c.type === EmailHeroImage);
  const hero = HERO_BY_DESIGN[design];
  let placed = hasOwnHero || !hero;
  const out: React.ReactNode[] = [];
  for (const child of list) {
    out.push(
      React.isValidElement<{ design?: EmailDesign }>(child) && child.type === EmailHeader
        ? React.cloneElement(child, { design })
        : child
    );
    if (!placed && React.isValidElement(child) && child.type === EmailContent && hero) {
      out.push(<EmailHeroImage key="auto-hero" src={`${EMAIL.assetUrl.replace(/\/logos\/email$/, "")}/email/${hero.file}`} alt={hero.alt} />);
      placed = true;
    }
  }
  return out;
}

export const EmailLayout = ({ children, preview, design = "transactional" }: EmailLayoutProps) => {
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <meta name="x-apple-disable-message-reformatting" />
        <Font
          fontFamily="Poppins"
          fallbackFontFamily={["Helvetica", "Arial", "sans-serif"] as never}
          webFont={{ url: "https://fonts.gstatic.com/s/poppins/v22/pxiEyp8kv8JHgFVrJJfecg.woff2", format: "woff2" }}
          fontWeight={400}
          fontStyle="normal"
        />
        <Font
          fontFamily="Poppins"
          fallbackFontFamily={["Helvetica", "Arial", "sans-serif"] as never}
          webFont={{ url: "https://fonts.gstatic.com/s/poppins/v22/pxiByp8kv8JHgFVrLEj6Z1xlFQ.woff2", format: "woff2" }}
          fontWeight={600}
          fontStyle="normal"
        />
        <style>{`
          body,table,td,a,p,h1,h2,h3 { font-family: ${EMAIL.fontSans}; }
          img { max-width:100%; border:0; outline:none; text-decoration:none; }
          a { color: ${EMAIL.colors.blue}; }
          .ref-cta { overflow-wrap:anywhere; }
          .ref-content td, .ref-content p, .ref-content span, .ref-content a { overflow-wrap:anywhere; word-break:break-word; }
          @media only screen and (max-width: 600px) {
            .ref-canvas, .ref-canvas > table > tbody > tr > td { padding: 0 !important; }
            .ref-card { border-radius: 0 !important; }
            .ref-heading { font-size: 26px !important; line-height: 32px !important; }
            .ref-header { padding: 18px 16px !important; }
            .ref-content { padding: 28px 20px 12px 20px !important; }
            .ref-products { padding: 22px 12px !important; }
            .ref-product-cell { width: 25% !important; padding: 0 4px !important; }
            .ref-product-logo { width: 48px !important; height: 48px !important; }
            .ref-footer { padding: 28px 20px 24px 20px !important; }
            .ref-card-pad { padding: 22px 20px 10px 18px !important; }
          }
          @media only screen and (max-width: 360px) {
            .ref-brand-name { font-size: 14px !important; }
            .ref-header { padding: 16px 10px !important; }
          }
        `}</style>
      </Head>
      {preview ? <Preview>{preview}</Preview> : null}
      <Body className="ref-canvas" style={main}>
        <Container className="ref-card" style={wrapper}>
          {withHero(children, design)}
        </Container>
      </Body>
    </Html>
  );
};

const main = {
  backgroundColor: EMAIL.colors.canvas,
  fontFamily: EMAIL.fontSans,
  padding: "32px 12px",
  margin: 0,
  color: EMAIL.colors.inkPrimary,
};

const wrapper = {
  backgroundColor: EMAIL.colors.cream,
  maxWidth: `${EMAIL.width}px`,
  width: "100%" as const,
  margin: "0 auto",
  borderRadius: "0",
};

export default EmailLayout;
