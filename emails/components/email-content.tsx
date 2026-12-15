import { Section, Text, Hr } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";

export const contentPad = { padding: "36px 36px 16px 36px", backgroundColor: EMAIL.colors.cream };

export const titleStyle = {
  color: EMAIL.colors.blue,
  fontSize: "30px",
  fontWeight: "600" as const,
  lineHeight: "37px",
  margin: "0 0 18px 0",
  fontFamily: EMAIL.fontSans,
  letterSpacing: "-0.015em",
  overflowWrap: "anywhere" as const,
  wordBreak: "break-word" as const,
  textAlign: "left" as const,
};

export const greetingStyle = {
  color: EMAIL.colors.inkPrimary,
  fontSize: "16px",
  fontWeight: "600" as const,
  lineHeight: "26px",
  margin: "0 0 12px 0",
  fontFamily: EMAIL.fontSans,
  textAlign: "left" as const,
};

export const bodyStyle = {
  color: EMAIL.colors.body,
  fontSize: "15px",
  lineHeight: "25px",
  margin: "0 0 16px 0",
  fontFamily: EMAIL.fontSans,
  overflowWrap: "anywhere" as const,
  wordBreak: "break-word" as const,
  textAlign: "left" as const,
};

export const mutedStyle = {
  color: EMAIL.colors.muted,
  fontSize: "12px",
  lineHeight: "19px",
  margin: "0 0 12px 0",
  fontFamily: EMAIL.fontSans,
  textAlign: "left" as const,
};

export const dividerStyle = {
  borderColor: EMAIL.colors.divider,
  borderTop: `1px solid ${EMAIL.colors.divider}`,
  margin: "24px 0",
};

export const softBoxStyle = {
  backgroundColor: EMAIL.colors.surfaceMuted,
  border: `1px solid ${EMAIL.colors.surfaceBorder}`,
  borderRadius: "20px",
  padding: "20px 22px",
  margin: "0 0 20px 0",
};

export function EmailTitle({ children }: { children: React.ReactNode }) {
  return <Text className="ref-heading" style={titleStyle}>{children}</Text>;
}

export function EmailGreeting({ name }: { name?: string }) {
  const text = name && name.trim() ? `Hi ${name.trim()},` : "Hello,";
  return <Text style={greetingStyle}>{text}</Text>;
}

export function EmailHighlight({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        color: EMAIL.colors.blue,
        fontWeight: 600,
      }}
    >
      {children}
    </span>
  );
}

export function EmailBody({ children }: { children: React.ReactNode }) {
  return <Text style={bodyStyle}>{children}</Text>;
}

export function EmailMuted({ children }: { children: React.ReactNode }) {
  return <Text style={mutedStyle}>{children}</Text>;
}

export function EmailDivider() {
  return <Hr style={dividerStyle} />;
}

export function EmailContent({ children }: { children: React.ReactNode }) {
  return <Section className="ref-content" style={contentPad}>{children}</Section>;
}

export function EmailNotice({
  children,
  variant = "info",
}: {
  children: React.ReactNode;
  variant?: "info" | "success" | "warning" | "alert";
}) {
  let bg: string = EMAIL.colors.surfaceMuted;
  let border: string = EMAIL.colors.surfaceBorder;
  let text: string = EMAIL.colors.inkPrimary;

  if (variant === "success") {
    bg = EMAIL.colors.successBg;
    border = EMAIL.colors.successBorder;
    text = EMAIL.colors.successText;
  } else if (variant === "warning") {
    bg = EMAIL.colors.warningBg;
    border = EMAIL.colors.warningBorder;
    text = EMAIL.colors.warningText;
  } else if (variant === "alert") {
    bg = EMAIL.colors.alertBg;
    border = EMAIL.colors.alertBorder;
    text = EMAIL.colors.alertText;
  }

  return (
    <Section
      style={{
        backgroundColor: bg,
        border: `1px solid ${border}`,
        borderRadius: "20px",
        padding: "18px 22px",
        margin: "16px 0 20px 0",
      }}
    >
      <Text
        style={{
          color: text,
          fontSize: "14px",
          lineHeight: "22px",
          margin: 0,
          fontFamily: EMAIL.fontSans,
          textAlign: "left",
        }}
      >
        {children}
      </Text>
    </Section>
  );
}

export function EmailInfoGrid({ children }: { children: React.ReactNode }) {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        borderCollapse: "separate",
        borderSpacing: 0,
        tableLayout: "fixed",
        backgroundColor: "#FFFFFF",
        border: `1px solid ${EMAIL.colors.surfaceBorder}`,
        borderRadius: "20px",
        margin: "16px 0 20px 0",
        overflow: "hidden",
      }}
    >
      <tbody>{children}</tbody>
    </table>
  );
}

export function EmailInfoRow({
  label,
  value,
  isLast = false,
}: {
  label: string;
  value: React.ReactNode;
  isLast?: boolean;
}) {
  return (
    <tr
    >
      <td
        className="ref-info-label"
        style={{
          borderBottom: isLast ? "none" : `1px solid ${EMAIL.colors.surfaceBorder}`,
          padding: "13px 18px",
          color: EMAIL.colors.muted,
          fontSize: "12px",
          fontWeight: 700,
          fontFamily: EMAIL.fontSans,
          width: "38%",
          verticalAlign: "top",
        }}
      >
        {label}
      </td>
      <td
        style={{
          borderBottom: isLast ? "none" : `1px solid ${EMAIL.colors.surfaceBorder}`,
          padding: "13px 18px",
          color: EMAIL.colors.inkPrimary,
          fontSize: "13px",
          fontWeight: 600,
          fontFamily: EMAIL.fontSans,
          verticalAlign: "top",
          wordBreak: "break-word",
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </td>
    </tr>
  );
}

/** Numbered steps: big blue numbers beside a bold blue title and body text. */
export function EmailStepList({
  steps,
}: {
  steps: Array<{ title: string; desc: string }>;
}) {
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "16px 0 20px 0" }}>
      <tbody>
        {steps.map((s, idx) => (
          <tr key={idx}>
            <td style={{ width: "34px", verticalAlign: "top", paddingBottom: idx === steps.length - 1 ? 0 : "16px" }}>
              <Text style={{ margin: 0, fontSize: "22px", lineHeight: "26px", fontWeight: 600, color: EMAIL.colors.blue, fontFamily: EMAIL.fontSans }}>
                {idx + 1}.
              </Text>
            </td>
            <td style={{ verticalAlign: "top", paddingBottom: idx === steps.length - 1 ? 0 : "16px" }}>
              <Text style={{ margin: "2px 0 2px 0", fontSize: "15px", lineHeight: "22px", fontWeight: 600, color: EMAIL.colors.blue, fontFamily: EMAIL.fontSans }}>
                {s.title}
              </Text>
              <Text style={{ margin: 0, fontSize: "14px", lineHeight: "22px", color: EMAIL.colors.body, fontFamily: EMAIL.fontSans }}>{s.desc}</Text>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Coral round bullets. Pass onBand for white text on the blue band. */
export function EmailBulletList({ items, onBand = false }: { items: string[]; onBand?: boolean }) {
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "12px 0 18px 0" }}>
      <tbody>
        {items.map((it, idx) => (
          <tr key={idx}>
            <td style={{ width: "26px", verticalAlign: "top", paddingTop: "6px", paddingBottom: "10px" }}>
              <div style={{ width: "12px", height: "12px", borderRadius: "6px", backgroundColor: EMAIL.colors.coral, lineHeight: "12px", fontSize: "1px" }}>&nbsp;</div>
            </td>
            <td style={{ verticalAlign: "top", paddingBottom: "10px" }}>
              <Text style={{ margin: 0, fontSize: "14px", lineHeight: "22px", color: onBand ? EMAIL.colors.bandText : EMAIL.colors.body, fontFamily: EMAIL.fontSans }}>{it}</Text>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Royal-blue band with white text (the bold middle section of the design). */
export function EmailBand({ title, children }: { title?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Section className="ref-content" style={{ backgroundColor: EMAIL.colors.band, padding: "36px 36px 20px 36px" }}>
      {title ? (
        <Text className="ref-heading" style={{ ...titleStyle, color: "#FFFFFF", fontSize: "26px", lineHeight: "33px" }}>
          {title}
        </Text>
      ) : null}
      <div style={{ color: EMAIL.colors.bandText, fontFamily: EMAIL.fontSans, fontSize: "15px", lineHeight: "24px" }}>{children}</div>
    </Section>
  );
}
