import { Section, Text, Hr, Img } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";
import { useEmailTemplate } from "./email-design";
import { TEMPLATE_A, TemplateAHighlightCard } from "@/lib/email/templates/templateA";
import { TEMPLATE_B } from "@/lib/email/templates/templateB";

export { TemplateAHighlightCard };

export const contentPad = { padding: "4px 0 8px 0" };
export const softBoxStyle = {
  backgroundColor: "#FAF7F3",
  border: "1px solid #D8C7C9",
  borderRadius: "10px",
  padding: "14px 16px",
  margin: "12px 0",
};

export const titleStyle = {
  color: TEMPLATE_A.ink,
  fontSize: "26px",
  fontWeight: "400" as const,
  lineHeight: "32px",
  margin: "0 0 12px 0",
  fontFamily: TEMPLATE_A.fontSerif,
  textAlign: "center" as const,
};

export const greetingStyle = {
  color: TEMPLATE_A.ink,
  fontSize: "15px",
  fontWeight: "600" as const,
  lineHeight: "24px",
  margin: "0 0 10px 0",
  fontFamily: TEMPLATE_A.fontSans,
  textAlign: "left" as const,
};

export const bodyStyle = {
  color: TEMPLATE_A.bodyInk,
  fontSize: "13.5px",
  lineHeight: "22px",
  margin: "0 0 14px 0",
  fontFamily: TEMPLATE_A.fontSans,
  textAlign: "left" as const,
};

export const mutedStyle = {
  color: TEMPLATE_A.mutedInk,
  fontSize: "12px",
  lineHeight: "19px",
  margin: "0 0 10px 0",
  fontFamily: TEMPLATE_A.fontSans,
  textAlign: "left" as const,
};

export function EmailTitle({ children }: { children: React.ReactNode }) {
  const { template } = useEmailTemplate();
  const isB = template === "B";
  return (
    <Text
      style={{
        margin: "0 0 14px 0",
        fontFamily: isB ? TEMPLATE_B.fontCondensed : TEMPLATE_A.fontSerif,
        fontSize: isB ? "24px" : "28px",
        lineHeight: isB ? "28px" : "34px",
        fontWeight: isB ? 500 : 400,
        textTransform: isB ? "uppercase" : "none",
        letterSpacing: isB ? "0.04em" : "-0.01em",
        color: isB ? TEMPLATE_B.ink : TEMPLATE_A.ink,
        textAlign: "center",
      }}
    >
      {children}
    </Text>
  );
}

export function EmailGreeting({ name }: { name?: string }) {
  const { template } = useEmailTemplate();
  const isB = template === "B";
  const text = name && name.trim() ? `Hi ${name.trim()},` : "Hello,";
  return (
    <Text
      style={{
        ...greetingStyle,
        color: isB ? TEMPLATE_B.ink : TEMPLATE_A.ink,
        fontFamily: isB ? TEMPLATE_B.fontSans : TEMPLATE_A.fontSans,
      }}
    >
      {text}
    </Text>
  );
}

export function EmailHighlight({ children }: { children: React.ReactNode }) {
  const { template } = useEmailTemplate();
  return (
    <span style={{ color: template === "B" ? TEMPLATE_B.ink : TEMPLATE_A.accent, fontWeight: 700 }}>
      {children}
    </span>
  );
}

export function EmailBody({ children }: { children: React.ReactNode }) {
  const { template } = useEmailTemplate();
  return (
    <Text
      style={{
        ...bodyStyle,
        color: template === "B" ? TEMPLATE_B.ink : TEMPLATE_A.bodyInk,
        fontFamily: template === "B" ? TEMPLATE_B.fontSans : TEMPLATE_A.fontSans,
      }}
    >
      {children}
    </Text>
  );
}

export function EmailMuted({ children, center = false }: { children: React.ReactNode; center?: boolean }) {
  const { template } = useEmailTemplate();
  return (
    <Text
      style={{
        ...mutedStyle,
        color: template === "B" ? "#6B4E42" : TEMPLATE_A.mutedInk,
        textAlign: center ? "center" : "left",
      }}
    >
      {children}
    </Text>
  );
}

export function EmailDivider() {
  const { template } = useEmailTemplate();
  return (
    <Hr
      style={{
        border: "none",
        borderTop: `1px solid ${template === "B" ? TEMPLATE_B.divider : "#EEDBD5"}`,
        margin: "20px 0",
      }}
    />
  );
}

export function EmailContent({ children }: { children: React.ReactNode }) {
  return <div style={contentPad}>{children}</div>;
}

export function EmailNotice({
  children,
  title,
  variant = "info",
}: {
  children: React.ReactNode;
  title?: string;
  variant?: "info" | "success" | "warning" | "alert";
}) {
  const { template } = useEmailTemplate();
  const isB = template === "B";
  const bg = isB
    ? "#FFFFFF"
    : variant === "alert"
      ? "#FFECE7"
      : variant === "success"
        ? "#E9F8EF"
        : "#F8FAFC";
  const border = isB ? TEMPLATE_B.divider : "#E5E7EB";
  const leftAccent = isB ? TEMPLATE_B.ink : "#0A0A0C";
  const textColor = variant === "alert" ? "#9E2A15" : isB ? TEMPLATE_B.ink : TEMPLATE_A.ink;

  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        margin: "10px 0 18px 0",
        backgroundColor: bg,
        border: `1px solid ${border}`,
        borderLeft: `3px solid ${leftAccent}`,
        borderRadius: "14px",
      }}
    >
      <tbody>
        <tr>
          <td style={{ padding: "12px 16px" }}>
            {title ? (
              <Text style={{ margin: "0 0 4px 0", fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: textColor }}>
                {title}
              </Text>
            ) : null}
            <Text style={{ margin: 0, fontSize: "13px", lineHeight: "20px", color: textColor }}>
              {children}
            </Text>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** Stacked Cream / Blush Card for Structured Attributes. */
export function EmailInfoGrid({ children }: { children: React.ReactNode }) {
  const { template } = useEmailTemplate();
  const isB = template === "B";
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        backgroundColor: isB ? "#FFFFFF" : "#F8FAFC",
        border: isB ? `1px solid ${TEMPLATE_B.divider}` : "1px solid #E5E7EB",
        borderRadius: "18px",
        margin: "12px 0 20px 0",
      }}
    >
      <tbody>
        <tr>
          <td style={{ padding: "18px 20px 8px 20px" }}>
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
  const { template } = useEmailTemplate();
  const isB = template === "B";
  return (
    <tr>
      <td style={{ padding: "0 0 12px 0", verticalAlign: "top" }}>
        <Text
          style={{
            margin: "0 0 2px 0",
            color: isB ? "#6B4E42" : TEMPLATE_A.accent,
            fontSize: "11px",
            lineHeight: "16px",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          {label}
        </Text>
        <div
          style={{
            color: isB ? TEMPLATE_B.ink : TEMPLATE_A.ink,
            fontSize: "14px",
            lineHeight: "20px",
            fontWeight: 600,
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

export function EmailStepList({
  steps,
}: {
  steps: Array<{ title: string; desc: string }>;
}) {
  const { template } = useEmailTemplate();
  const isB = template === "B";
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "14px 0 18px 0" }}>
      <tbody>
        {steps.map((s, idx) => (
          <tr key={idx}>
            <td style={{ width: "36px", verticalAlign: "top", paddingBottom: idx === steps.length - 1 ? 0 : "14px" }}>
              <Text
                style={{
                  margin: 0,
                  fontFamily: isB ? TEMPLATE_B.fontCondensed : TEMPLATE_A.fontSerif,
                  fontSize: "18px",
                  lineHeight: "24px",
                  fontWeight: 600,
                  color: isB ? TEMPLATE_B.ink : TEMPLATE_A.accent,
                }}
              >
                0{idx + 1}
              </Text>
            </td>
            <td style={{ verticalAlign: "top", paddingBottom: idx === steps.length - 1 ? 0 : "14px" }}>
              <Text style={{ margin: "0 0 2px 0", fontSize: "14px", lineHeight: "20px", fontWeight: 700, color: isB ? TEMPLATE_B.ink : TEMPLATE_A.ink }}>
                {s.title}
              </Text>
              <Text style={{ margin: 0, fontSize: "13px", lineHeight: "20px", color: isB ? "#6B4E42" : TEMPLATE_A.bodyInk }}>
                {s.desc}
              </Text>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function EmailBulletList({ items, onBand = false }: { items: string[]; onBand?: boolean }) {
  const { template } = useEmailTemplate();
  const isB = template === "B";
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "10px 0 16px 0" }}>
      <tbody>
        {items.map((it, idx) => (
          <tr key={idx}>
            <td style={{ width: "22px", verticalAlign: "top", paddingTop: "7px", paddingBottom: "8px" }}>
              <div
                style={{
                  width: "7px",
                  height: "7px",
                  borderRadius: "4px",
                  backgroundColor: onBand ? "#FFFFFF" : isB ? TEMPLATE_B.ink : TEMPLATE_A.accent,
                  fontSize: "1px",
                }}
              >
                &nbsp;
              </div>
            </td>
            <td style={{ verticalAlign: "top", paddingBottom: "8px" }}>
              <Text style={{ margin: 0, fontSize: "13.5px", lineHeight: "20px", color: onBand ? "#FFFFFF" : isB ? TEMPLATE_B.ink : TEMPLATE_A.bodyInk }}>
                {it}
              </Text>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function EmailBand({ title, children }: { title?: React.ReactNode; children: React.ReactNode }) {
  const { template } = useEmailTemplate();
  const isB = template === "B";
  return (
    <Section
      style={{
        backgroundColor: isB ? TEMPLATE_B.espressoBg : TEMPLATE_A.accent,
        borderRadius: "14px",
        padding: "22px 20px",
        margin: "12px 0",
        color: "#FFFFFF",
      }}
    >
      {title ? (
        <Text
          style={{
            margin: "0 0 8px 0",
            fontFamily: isB ? TEMPLATE_B.fontScript : TEMPLATE_A.fontSerif,
            fontSize: "24px",
            lineHeight: "30px",
            color: "#FFFFFF",
          }}
        >
          {title}
        </Text>
      ) : null}
      <div style={{ color: "#FFFFFF", fontSize: "13.5px", lineHeight: "21px" }}>{children}</div>
    </Section>
  );
}

export function EmailHeroImage({ src, alt }: { src: string; alt: string; background?: string }) {
  return (
    <Section style={{ padding: "8px 0 12px 0", textAlign: "center" }}>
      <Img
        src={src}
        alt={alt}
        width={480}
        style={{ display: "block", margin: "0 auto", width: "100%", maxWidth: "480px", height: "auto", borderRadius: "14px", border: 0 }}
      />
    </Section>
  );
}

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
  const { template } = useEmailTemplate();
  const bg =
    tone === "cream"
      ? template === "B"
        ? TEMPLATE_B.ivoryBg
        : TEMPLATE_A.yellowCard
      : tone === "lavender"
        ? TEMPLATE_B.envelopeBg
        : "#FFFFFF";
  return (
    <Section style={{ backgroundColor: bg, borderRadius: "14px", padding: "18px 20px", margin: "10px 0", textAlign: center ? "center" : "left" }}>
      {title ? (
        <Text
          style={{
            margin: "0 0 10px 0",
            fontFamily: template === "B" ? TEMPLATE_B.fontScript : TEMPLATE_A.fontSerif,
            fontSize: "24px",
            lineHeight: "30px",
            color: template === "B" ? TEMPLATE_B.ink : TEMPLATE_A.ink,
            textAlign: center ? "center" : "left",
          }}
        >
          {title}
        </Text>
      ) : null}
      {children}
    </Section>
  );
}

export function EmailCard({ children }: { children: React.ReactNode }) {
  const { template } = useEmailTemplate();
  const isB = template === "B";
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        backgroundColor: isB ? TEMPLATE_B.envelopeBg : TEMPLATE_A.yellowCard,
        borderRadius: "14px",
        margin: "10px 0 18px 0",
        textAlign: "left",
      }}
    >
      <tbody>
        <tr>
          <td style={{ padding: "18px 20px" }}>{children}</td>
        </tr>
      </tbody>
    </table>
  );
}
