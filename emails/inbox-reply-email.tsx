import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailContent, bodyStyle } from "./components/email-content";
import { TEMPLATE_B } from "@/lib/email/templates/templateB";

export interface InboxReplyEmailProps {
  /** The reply text. Supports **bold**, "- " bullet lines and blank-line paragraphs. */
  reply: string;
  subject?: string;
}

/** **bold** → <strong>; everything else stays plain text (React escapes it). */
function inline(text: string, keyBase: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={`${keyBase}-${i}`} style={{ color: "#0B2545" }}>{part.slice(2, -2)}</strong>
    ) : (
      <React.Fragment key={`${keyBase}-${i}`}>{part}</React.Fragment>
    ),
  );
}

/** Blank-line separated blocks; a block of "- " / "• " / "1. " lines becomes a list. */
function blocks(reply: string): React.ReactNode[] {
  return reply
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((block, bi) => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      const bullet = /^([-•*]|\d+[.)])\s+/;
      if (lines.length && lines.every((l) => bullet.test(l))) {
        const ordered = /^\d/.test(lines[0]);
        const items = lines.map((l, li) => <li key={li} style={{ margin: "0 0 6px" }}>{inline(l.replace(bullet, ""), `${bi}-${li}`)}</li>);
        return ordered ? (
          <ol key={bi} style={{ margin: "0 0 14px", paddingLeft: "20px" }}>{items}</ol>
        ) : (
          <ul key={bi} style={{ margin: "0 0 14px", paddingLeft: "20px" }}>{items}</ul>
        );
      }
      return (
        <p key={bi} style={{ margin: "0 0 14px" }}>
          {lines.map((l, li) => (
            <React.Fragment key={li}>
              {li > 0 && <br />}
              {inline(l, `${bi}-${li}`)}
            </React.Fragment>
          ))}
        </p>
      );
    });
}

export default function InboxReplyEmail({ reply, subject }: InboxReplyEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="notification"
      preview={subject ? `Re: ${subject}` : "A reply from Logic Intelligence Technologies"}
      heroHeadline="THANK YOU FOR WRITING TO US"
      heroScriptLine="Logic Intelligence Technologies"
      heroCtaLabel="VISIT OUR WEBSITE"
      heroCtaHref="https://www.logicintelligencetechnologies.in"
      sectionScriptHeading="Our reply"
    >
      <EmailHeader />
      <EmailContent>
        {/* A div, not <p>: the reply contains its own paragraphs and lists. */}
        <div style={{ ...bodyStyle, color: TEMPLATE_B.ink, fontFamily: TEMPLATE_B.fontSans, margin: 0 }}>{blocks(reply)}</div>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
