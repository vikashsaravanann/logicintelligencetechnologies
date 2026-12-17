import { Link, Section, Text } from "@react-email/components";
import * as React from "react";
import { useEmailTemplate } from "./email-design";
import { TEMPLATE_A } from "@/lib/email/templates/templateA";
import { TEMPLATE_B } from "@/lib/email/templates/templateB";

interface EmailButtonProps {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "teal" | "blue" | "charcoal" | "light";
  align?: "left" | "center";
  showFallbackUrl?: boolean;
}

export const EmailButton = ({
  href,
  children,
  variant = "primary",
  showFallbackUrl = false,
  align = "center",
}: EmailButtonProps) => {
  const { template } = useEmailTemplate();
  const isB = template === "B";

  let backgroundColor: string = isB ? TEMPLATE_B.espressoBg : TEMPLATE_A.accent;
  let color: string = "#FFFFFF";
  let border = "none";

  if (variant === "secondary") {
    backgroundColor = isB ? TEMPLATE_B.pillBlush : "#FFFFFF";
    color = isB ? TEMPLATE_B.ink : TEMPLATE_A.ink;
    border = isB ? `1px solid ${TEMPLATE_B.ink}` : `1px solid ${TEMPLATE_A.accent}`;
  } else if (variant === "light") {
    backgroundColor = isB ? TEMPLATE_B.pillIvory : "#FFFFFF";
    color = isB ? TEMPLATE_B.ink : TEMPLATE_A.ink;
  } else if (variant === "charcoal") {
    backgroundColor = isB ? TEMPLATE_B.espressoBg : TEMPLATE_A.ink;
    color = "#FFFFFF";
  }

  return (
    <Section style={{ margin: "20px 0 22px 0", textAlign: align }}>
      <Link
        href={href}
        style={{
          display: "inline-block",
          backgroundColor,
          color,
          border,
          fontSize: "11px",
          fontWeight: 700,
          lineHeight: "18px",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          padding: "12px 28px",
          borderRadius: "999px",
          textDecoration: "none",
          fontFamily: isB ? TEMPLATE_B.fontSans : TEMPLATE_A.fontSans,
          textAlign: "center",
          maxWidth: "100%",
        }}
      >
        {children}
      </Link>
      {showFallbackUrl ? (
        <Text
          style={{
            margin: "12px auto 0 auto",
            maxWidth: "440px",
            color: isB ? "#6B4E42" : TEMPLATE_A.mutedInk,
            fontSize: "11.5px",
            lineHeight: "17px",
            textAlign: align,
          }}
        >
          If the button above does not open, copy this link:{" "}
          <Link href={href} style={{ color: isB ? TEMPLATE_B.ink : TEMPLATE_A.accent, wordBreak: "break-all" }}>
            {href}
          </Link>
        </Text>
      ) : null}
    </Section>
  );
};

export default EmailButton;
