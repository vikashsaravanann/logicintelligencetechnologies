import { Section, Img, Text } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";
import type { EmailDesign } from "./email-design";

interface EmailHeaderProps {
  subBrand?: string;
  design?: EmailDesign;
}

/**
 * CSC Circle-inspired clean editorial header:
 * Centered circular LIT logo (64x64) + uppercase tracked wordmark + subtle divider.
 */
export const EmailHeader = ({ subBrand }: EmailHeaderProps) => {
  return (
    <Section className="ref-header" style={header}>
      <Img
        src={EMAIL.logoUrl}
        alt={EMAIL.company}
        width="64"
        height="64"
        style={logo}
      />
      <Text className="ref-wordmark" style={brand}>
        {EMAIL.companyFull}
      </Text>
      {subBrand ? (
        <Text style={subBrandStyle}>{subBrand}</Text>
      ) : (
        <Text style={taglineStyle}>LOGIC · INTELLIGENCE · SCALE</Text>
      )}
    </Section>
  );
};

const header = {
  padding: "32px 24px 22px",
  textAlign: "center" as const,
  backgroundColor: EMAIL.colors.cardBg,
  borderBottom: `1px solid ${EMAIL.colors.cardBorder}`,
};

const logo = {
  display: "block",
  margin: "0 auto 12px auto",
  borderRadius: "50%",
  border: `1px solid ${EMAIL.colors.cardBorder}`,
  width: "64px",
  height: "64px",
  objectFit: "cover" as const,
};

const brand = {
  color: EMAIL.colors.inkPrimary,
  fontSize: "13px",
  fontWeight: "800" as const,
  lineHeight: "18px",
  margin: "0 auto",
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
  whiteSpace: "nowrap" as const,
  fontFamily: EMAIL.fontSans,
  textAlign: "center" as const,
};

const subBrandStyle = {
  color: EMAIL.colors.accent,
  fontSize: "10px",
  fontWeight: "700" as const,
  lineHeight: "15px",
  margin: "6px auto 0 auto",
  letterSpacing: "0.1em",
  textTransform: "uppercase" as const,
  fontFamily: EMAIL.fontMono,
  textAlign: "center" as const,
};

const taglineStyle = {
  color: EMAIL.colors.faint,
  fontSize: "10px",
  fontWeight: "700" as const,
  lineHeight: "14px",
  margin: "5px auto 0 auto",
  letterSpacing: "0.14em",
  textTransform: "uppercase" as const,
  fontFamily: EMAIL.fontMono,
  textAlign: "center" as const,
};

export default EmailHeader;
