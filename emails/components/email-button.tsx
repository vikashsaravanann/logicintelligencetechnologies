import * as React from "react";
import { TOKEN } from "./email-looks";
import { EMAIL } from "./email-styles";

export interface EmailButtonProps {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  align?: "left" | "center";
  showFallbackUrl?: boolean;
}

/** A button as a table cell, so that its colour also appears in mail apps that ignore styles on links. */
export function EmailButton({ href, children, variant = "primary", align = "center", showFallbackUrl = false }: EmailButtonProps) {
  const [fill, ink] = variant === "primary" ? [EMAIL.colors.button, EMAIL.colors.buttonText] : [EMAIL.colors.step, EMAIL.colors.strong];
  return (
    <div style={{ margin: "20px 0 16px 0", textAlign: align }}>
      <table role="presentation" cellPadding={0} cellSpacing={0} align={align} style={align === "center" ? { margin: "0 auto" } : undefined}>
        <tbody>
          <tr>
            <td align="center" {...{ bgcolor: fill }} style={{ backgroundColor: fill, borderRadius: TOKEN.buttonRadius }}>
              <a href={href} style={{ display: "inline-block", padding: "13px 30px", fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "20px", fontWeight: 600, color: ink, textDecoration: "none" }}>{children}</a>
            </td>
          </tr>
        </tbody>
      </table>
      {showFallbackUrl ? (
        <div style={{ clear: "both", paddingTop: "12px", fontFamily: EMAIL.font, fontSize: "13px", lineHeight: "20px", color: EMAIL.colors.text, textAlign: align }}>
          If the button does not open, copy this link:<br />
          <a href={href} style={{ color: EMAIL.colors.text, textDecoration: "underline", wordBreak: "break-all" }}>{href}</a>
        </div>
      ) : null}
    </div>
  );
}

export default EmailButton;
