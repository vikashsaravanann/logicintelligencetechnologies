import { Img, Text } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";

const { colors } = EMAIL;
const text = (extra: React.CSSProperties = {}): React.CSSProperties => ({ margin: "0 0 14px 0", fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "24px", color: colors.text, textAlign: "left", wordBreak: "break-word", overflowWrap: "anywhere", ...extra });

/** For templates that lay out a text of their own. */
export const bodyStyle = text();
export const softBoxStyle: React.CSSProperties = { backgroundColor: colors.box, border: `1px solid ${colors.edge}`, borderRadius: EMAIL.radius, padding: "18px 20px", margin: "18px 0" };

export function EmailContent({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}

export function EmailGreeting({ name }: { name?: string }) {
  return <Text style={text({ fontWeight: 600 })}>{name?.trim() ? `Hi ${name.trim()},` : "Hello,"}</Text>;
}

export function EmailHighlight({ children }: { children: React.ReactNode }) {
  return <strong>{children}</strong>;
}

export function EmailBody({ children }: { children: React.ReactNode }) {
  return <Text style={text()}>{children}</Text>;
}

/** Smaller text for additions. */
export function EmailMuted({ children, center = false }: { children: React.ReactNode; center?: boolean }) {
  return <Text style={text({ fontSize: "13px", lineHeight: "21px", margin: "0 0 12px 0", textAlign: center ? "center" : "left" })}>{children}</Text>;
}

/** A heading in the middle, with a short curved line below it. */
function Heading({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ margin: "0 0 14px 0", textAlign: "center" }}>
      <div style={{ fontFamily: EMAIL.titleFont, fontSize: "16px", lineHeight: "23px", fontWeight: 700, color: colors.text }}>{children}</div>
      <div style={{ width: "40px", height: "3px", margin: "8px auto 0 auto", borderRadius: "3px", backgroundColor: colors.sky, fontSize: "1px", lineHeight: "3px" }}>&nbsp;</div>
    </div>
  );
}

function Box({ children, fill = colors.box, edge = colors.edge }: { children: React.ReactNode; fill?: string; edge?: string }) {
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "18px 0", backgroundColor: fill, border: `1px solid ${edge}`, borderRadius: EMAIL.radius, borderCollapse: "separate" }}>
      <tbody>
        <tr>
          <td {...{ bgcolor: fill }} style={{ padding: "18px 20px", borderRadius: EMAIL.radius, fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "24px", color: colors.text, textAlign: "left", wordBreak: "break-word", overflowWrap: "anywhere" }}>{children}</td>
        </tr>
      </tbody>
    </table>
  );
}

const NOTICE = {
  info: [colors.band, colors.edge],
  success: [colors.successFill, colors.successEdge],
  warning: [colors.warningFill, colors.warningEdge],
  alert: [colors.alertFill, colors.alertEdge],
} as const;

export function EmailNotice({ children, title, variant = "info" }: { children: React.ReactNode; title?: string; variant?: keyof typeof NOTICE }) {
  const [fill, edge] = NOTICE[variant];
  return (
    <Box fill={fill} edge={edge}>
      {title ? <strong style={{ display: "block", marginBottom: "4px" }}>{title}</strong> : null}
      {children}
    </Box>
  );
}

/** A box with a heading. */
export function EmailCard({ title, children }: { title?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Box>
      {title ? <Heading>{title}</Heading> : null}
      {children}
    </Box>
  );
}

export function EmailSection({ title, children }: { title?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ margin: "26px 0 0 0" }}>
      {title ? <Heading>{title}</Heading> : null}
      {children}
    </div>
  );
}

/** Labels at the left and their values at the right, in one box. On a phone the value goes below its label. */
export function EmailInfoGrid({ title, children }: { title?: React.ReactNode; children: React.ReactNode }) {
  const rows = React.Children.toArray(children).filter(React.isValidElement) as React.ReactElement<InfoRowProps>[];
  return (
    <Box>
      {title ? <Heading>{title}</Heading> : null}
      <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
        <tbody>{rows.map((row, index) => React.cloneElement(row, { first: index === 0 }))}</tbody>
      </table>
    </Box>
  );
}

interface InfoRowProps {
  label: string;
  value: React.ReactNode;
  /** Set by the box: the first row has no line above it. */
  first?: boolean;
}

export function EmailInfoRow({ label, value, first = false }: InfoRowProps) {
  const cell: React.CSSProperties = { padding: "10px 0", ...(first ? {} : { borderTop: `1px solid ${colors.line}` }), verticalAlign: "top", fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "22px", color: colors.text, textAlign: "left" };
  return (
    <tr>
      <td className="lit-stack" width="38%" style={{ ...cell, paddingRight: "12px" }}>{label}</td>
      <td className="lit-stack lit-value" style={{ ...cell, fontWeight: 700, wordBreak: "break-word", overflowWrap: "anywhere" }}>{value}</td>
    </tr>
  );
}

export function EmailStepList({ steps }: { steps: Array<{ title: string; desc: string }> }) {
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "14px 0 0 0" }}>
      <tbody>
        {steps.map((step, index) => (
          <tr key={index}>
            <td width="40" style={{ width: "40px", paddingBottom: index === steps.length - 1 ? 0 : "14px", verticalAlign: "top" }}>
              <div style={{ width: "28px", height: "28px", borderRadius: "14px", backgroundColor: colors.skyFill, fontFamily: EMAIL.font, fontSize: "14px", lineHeight: "28px", fontWeight: 700, color: colors.text, textAlign: "center" }}>{index + 1}</div>
            </td>
            <td style={{ paddingBottom: index === steps.length - 1 ? 0 : "14px", verticalAlign: "top", fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "23px", color: colors.text, textAlign: "left", wordBreak: "break-word", overflowWrap: "anywhere" }}>
              <strong style={{ display: "block" }}>{step.title}</strong>
              {step.desc}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function EmailBulletList({ items }: { items: string[] }) {
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "10px 0 0 0" }}>
      <tbody>
        {items.map((item, index) => (
          <tr key={index}>
            <td width="22" style={{ width: "22px", paddingBottom: index === items.length - 1 ? 0 : "8px", verticalAlign: "top", fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "23px", color: colors.text }}>&bull;</td>
            <td style={{ paddingBottom: index === items.length - 1 ? 0 : "8px", verticalAlign: "top", fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "23px", color: colors.text, textAlign: "left", wordBreak: "break-word", overflowWrap: "anywhere" }}>{item}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A picture on its own line. It never carries text that the reader needs. */
export function EmailPicture({ src, alt, href }: { src: string; alt: string; href?: string }) {
  const picture = <Img src={src} alt={alt} width={540} style={{ display: "block", width: "100%", maxWidth: "540px", height: "auto", margin: "0 auto", border: `1px solid ${colors.edge}`, borderRadius: EMAIL.radius }} />;
  return <div style={{ margin: "20px 0" }}>{href ? <a href={href}>{picture}</a> : picture}</div>;
}
