import { Html, Head, Body, Container, Preview } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";
import type { EmailDesign } from "./email-design";
import { EmailHeader } from "./email-header";

interface EmailLayoutProps {
  children: React.ReactNode;
  preview?: string;
  design?: EmailDesign;
}

/** CSC Circle-inspired clean editorial layout: #F8FAFC canvas, 600px crisp white card (#FFFFFF), 16px radius */
export const EmailLayout = ({ children, preview, design = "transactional" }: EmailLayoutProps) => {
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style>{`
          body,table,td,a,p,h1,h2 { font-family: ${EMAIL.fontSans}; }
          img { max-width:100%; }
          .ref-cta { overflow-wrap:anywhere; }
          @media only screen and (max-width: 620px) {
            .ref-canvas { padding: 0 !important; }
            .ref-wordmark { font-size: 9.5px !important; letter-spacing: .015em !important; }
            .ref-heading { font-size:24px!important; line-height:30px!important; }
            .ref-header { padding: 20px 8px 16px !important; }
            .ref-content { padding-left: 16px !important; padding-right: 16px !important; }
            .ref-footer { padding: 24px 14px 20px !important; }
          }
        `}</style>
      </Head>
      {preview ? <Preview>{preview}</Preview> : null}
      <Body className="ref-canvas" style={main}>
        <Container style={wrapper}>
          {React.Children.map(children, (child) =>
            React.isValidElement<{ design?: EmailDesign }>(child) && child.type === EmailHeader
              ? React.cloneElement(child, { design })
              : child
          )}
        </Container>
      </Body>
    </Html>
  );
};

const main = {
  backgroundColor: EMAIL.colors.pageBg,
  fontFamily: EMAIL.fontSans,
  padding: "28px 12px",
  margin: 0,
  width: "100%" as const,
  color: EMAIL.colors.inkPrimary,
};

const wrapper = {
  backgroundColor: EMAIL.colors.cardBg,
  maxWidth: `${EMAIL.width}px`,
  width: "100%" as const,
  margin: "0 auto",
  borderRadius: "16px",
  border: `1px solid ${EMAIL.colors.cardBorder}`,
  overflow: "hidden" as const,
};

export default EmailLayout;
