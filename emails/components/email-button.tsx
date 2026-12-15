import { Link, Section, Text } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";

interface EmailButtonProps {
  href: string;
  children: React.ReactNode;
  /** primary/blue/teal = royal-blue pill; secondary = white pill with blue outline; light = white pill for blue bands; charcoal = ink pill */
  variant?: "primary" | "secondary" | "teal" | "blue" | "charcoal" | "light";
  align?: "left" | "center";
  showFallbackUrl?: boolean;
}

export const EmailButton = ({
  href,
  children,
  variant = "primary",
  showFallbackUrl = false,
  align = "left",
}: EmailButtonProps) => {
  let btnStyle: React.CSSProperties = btnPrimary;
  if (variant === "secondary") {
    btnStyle = btnSecondary;
  } else if (variant === "teal" || variant === "blue") {
    btnStyle = btnBlue;
  } else if (variant === "charcoal") {
    btnStyle = btnCharcoal;
  } else if (variant === "light") {
    btnStyle = btnLight;
  }

  return (
    <Section style={{ ...wrap, textAlign: align }}>
      <Link href={href} className="ref-cta" style={btnStyle}>
        {children}
      </Link>
      {showFallbackUrl ? (
        <Text style={fallbackText}>
          If the button above does not work, copy and paste this link into your browser:
          <br />
          <Link href={href} style={fallbackLink}>
            {href}
          </Link>
        </Text>
      ) : null}
    </Section>
  );
};

const wrap = { margin: "24px 0 24px 0" };

const baseBtn: React.CSSProperties = {
  display: "inline-block",
  fontSize: "15px",
  fontWeight: "600" as const,
  lineHeight: "22px",
  padding: "12px 28px",
  borderRadius: "9999px",
  textDecoration: "none",
  fontFamily: EMAIL.fontSans,
  textAlign: "center" as const,
  letterSpacing: "0",
  boxSizing: "border-box",
  maxWidth: "100%",
};

const btnPrimary: React.CSSProperties = {
  ...baseBtn,
  backgroundColor: EMAIL.colors.primary,
  color: EMAIL.colors.ctaText,
};

const btnBlue: React.CSSProperties = {
  ...baseBtn,
  backgroundColor: EMAIL.colors.blue,
  color: "#FFFFFF",
};

const btnCharcoal: React.CSSProperties = {
  ...baseBtn,
  backgroundColor: EMAIL.colors.charcoal,
  color: "#FFFFFF",
};

const btnSecondary: React.CSSProperties = {
  ...baseBtn,
  backgroundColor: "#FFFFFF",
  color: EMAIL.colors.blue,
  border: `2px solid ${EMAIL.colors.blue}`,
  padding: "10px 26px",
};

const btnLight: React.CSSProperties = {
  ...baseBtn,
  backgroundColor: "#FFFFFF",
  color: EMAIL.colors.blue,
};

const fallbackText = {
  color: EMAIL.colors.muted,
  fontSize: "12px",
  lineHeight: "18px",
  margin: "16px 0 0 0",
  fontFamily: EMAIL.fontSans,
  textAlign: "left" as const,
};

const fallbackLink = {
  color: EMAIL.colors.link,
  wordBreak: "break-all" as const,
  overflowWrap: "anywhere" as const,
  textDecoration: "underline",
};

export default EmailButton;
