import { Section, Text, Hr, Img } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";

export const contentPad = { padding: "36px 36px 16px 36px", backgroundColor: EMAIL.colors.cream };

export const titleStyle = {
  color: EMAIL.colors.heading,
  fontSize: "30px",
  fontWeight: "700" as const,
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

export function EmailMuted({ children, center = false }: { children: React.ReactNode; center?: boolean }) {
  return <Text style={{ ...mutedStyle, textAlign: center ? "center" : "left" }}>{children}</Text>;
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

  void bg;
  void border;
  const dot =
    variant === "success" ? "#22A06B" : variant === "warning" ? "#F5A524" : variant === "alert" ? "#E5484D" : EMAIL.colors.coral;
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "4px 0 18px 0" }}>
      <tbody>
        <tr>
          <td style={{ width: "26px", verticalAlign: "top", paddingTop: "6px" }}>
            <div style={{ width: "12px", height: "12px", borderRadius: "6px", backgroundColor: dot, lineHeight: "12px", fontSize: "1px" }}>&nbsp;</div>
          </td>
          <td style={{ verticalAlign: "top" }}>
            <Text
              style={{
                color: variant === "info" ? EMAIL.colors.body : text,
                fontSize: "14px",
                lineHeight: "22px",
                margin: 0,
                fontFamily: EMAIL.fontSans,
                textAlign: "left",
              }}
            >
              {children}
            </Text>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** Details card: white, one large rounded corner, label above value (no table columns). */
export function EmailInfoGrid({ children }: { children: React.ReactNode }) {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: "0 56px 0 0",
        margin: "8px 0 24px 0",
      }}
    >
      <tbody>
        <tr>
          <td className="ref-card-pad" style={{ padding: "26px 28px 12px 28px" }}>
            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
              <tbody>{children}</tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function EmailInfoRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
  isLast?: boolean;
}) {
  return (
    <tr>
      <td style={{ padding: "0 0 14px 0", verticalAlign: "top" }}>
        <Text
          className="ref-info-label"
          style={{ margin: "0 0 2px 0", color: EMAIL.colors.blue, fontSize: "12px", lineHeight: "18px", fontWeight: 600, fontFamily: EMAIL.fontSans }}
        >
          {label}
        </Text>
        <div
          style={{
            color: EMAIL.colors.inkPrimary,
            fontSize: "15px",
            lineHeight: "22px",
            fontWeight: 500,
            fontFamily: EMAIL.fontSans,
            wordBreak: "break-word",
            overflowWrap: "anywhere",
          }}
        >
          {value}
        </div>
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

/** Black round bullets with black text. Pass onBand for white bullets and text on the sky band. */
export function EmailBulletList({ items, onBand = false }: { items: string[]; onBand?: boolean }) {
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "12px 0 18px 0" }}>
      <tbody>
        {items.map((it, idx) => (
          <tr key={idx}>
            <td style={{ width: "26px", verticalAlign: "top", paddingTop: "6px", paddingBottom: "10px" }}>
              <div style={{ width: "10px", height: "10px", borderRadius: "5px", backgroundColor: onBand ? "#FFFFFF" : EMAIL.colors.bullet, lineHeight: "10px", fontSize: "1px" }}>&nbsp;</div>
            </td>
            <td style={{ verticalAlign: "top", paddingBottom: "10px" }}>
              <Text style={{ margin: 0, fontSize: "14.5px", lineHeight: "22px", color: onBand ? EMAIL.colors.bandText : EMAIL.colors.bullet, fontFamily: EMAIL.fontSans }}>{it}</Text>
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
    <Section className="ref-content" style={{ backgroundColor: EMAIL.colors.band, padding: "40px 36px 28px 36px" }}>
      {title ? (
        <Text className="ref-heading" style={{ ...titleStyle, color: "#FFFFFF", fontSize: "26px", lineHeight: "33px", fontWeight: "500" as const }}>
          {title}
        </Text>
      ) : null}
      <div style={{ color: EMAIL.colors.bandText, fontFamily: EMAIL.fontSans, fontSize: "15px", lineHeight: "24px" }}>{children}</div>
    </Section>
  );
}

/** Full-width picture, edge to edge, like the reference heroes. */
export function EmailHeroImage({ src, alt, background }: { src: string; alt: string; background?: string }) {
  return (
    <Section className="ref-hero" style={{ backgroundColor: background || EMAIL.colors.cream, padding: 0 }}>
      <Img src={src} alt={alt} width="560" style={{ display: "block", width: "100%", maxWidth: "560px", height: "auto", border: 0 }} />
    </Section>
  );
}

/** A full-width section: white (default), cream or lavender. Optional centred title. */
export function EmailSection({
  title,
  children,
  tone = "white",
  center = false,
}: {
  title?: React.ReactNode;
  children: React.ReactNode;
  tone?: "white" | "cream" | "lavender";
  center?: boolean;
}) {
  const bg = tone === "cream" ? EMAIL.colors.cream : tone === "lavender" ? EMAIL.colors.lavender : "#FFFFFF";
  return (
    <Section className="ref-content" style={{ backgroundColor: bg, padding: "40px 36px 28px 36px", textAlign: center ? "center" : "left" }}>
      {title ? (
        <Text className="ref-heading" style={{ ...titleStyle, fontSize: "26px", lineHeight: "33px", textAlign: center ? "center" : "left" }}>
          {title}
        </Text>
      ) : null}
      {children}
    </Section>
  );
}

/** Cream card with one large rounded corner (for white sections). */
export function EmailCard({ children }: { children: React.ReactNode }) {
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ backgroundColor: EMAIL.colors.cream, borderRadius: "0 56px 0 0", margin: "8px 0 24px 0", textAlign: "left" }}>
      <tbody>
        <tr>
          <td className="ref-card-pad" style={{ padding: "28px 28px 14px 22px" }}>{children}</td>
        </tr>
      </tbody>
    </table>
  );
}
