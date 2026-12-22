/**
 * Pure helpers for files and agreement checks on the messaging channels.
 */

/** Every 64-character SHA-256 code in a message or document, lower-case, unique. */
export function extractAgreementCodes(text: string): string[] {
  const found = text.toLowerCase().match(/(?<![0-9a-f])[0-9a-f]{64}(?![0-9a-f])/g) ?? [];
  return Array.from(new Set(found)).slice(0, 5);
}

export type AgreementCheck = {
  code: string;
  document: {
    documentType: string;
    reference: string;
    title: string;
    issuedAt: string | null;
    signatory: string | null;
    organisation: string | null;
  } | null;
};

function istDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);
}

/**
 * The fixed reply for an agreement check. Wording is deterministic so the
 * model can never turn "not found" into "genuine".
 */
export function agreementCheckReply(checks: readonly AgreementCheck[]): string {
  const lines: string[] = ["**LIT document check**", ""];
  for (const c of checks) {
    const short = `${c.code.slice(0, 8)}…${c.code.slice(-6)}`;
    if (c.document) {
      const d = c.document;
      const when = istDate(d.issuedAt);
      lines.push(`✅ **Genuine:** issued by Logic Intelligence Technologies (code ${short})`);
      lines.push(`• ${d.documentType}: ${d.title}`);
      lines.push(`• Reference: ${d.reference}`);
      if (d.organisation) lines.push(`• Organisation: ${d.organisation}`);
      if (d.signatory) lines.push(`• Signed by: ${d.signatory}`);
      if (when) lines.push(`• Date: ${when}`);
    } else {
      lines.push(`❌ **Not verified:** code ${short} does not match any document issued by Logic Intelligence Technologies.`);
      lines.push("• If you received it from someone claiming to be LIT, please don't act on it and email hello@logicintelligencetechnologies.in.");
    }
    lines.push("");
  }
  lines.push("You can also check any code at https://www.logicintelligencetechnologies.in/verify");
  return lines.join("\n").trim();
}

/** Reply when a document has no SHA-256 code we can check. */
export const NO_CODE_IN_DOCUMENT =
  "**LIT document check**\n\nI read the file, but it has no 64-character SHA-256 verification code, so I can't confirm it was issued by Logic Intelligence Technologies.\n\n• Every LIT agreement, quotation, invoice and receipt prints this code.\n• Send me the code, or check it at https://www.logicintelligencetechnologies.in/verify";

/** True when a message is mostly a verification request rather than a general question. */
export function asksToVerify(text: string): boolean {
  return /\b(verify|verification|genuine|original|real|fake|valid|authentic|check (this|the) (agreement|document|pdf))\b|சரிபார்|உண்மை|original ah|genuine ah/i.test(text);
}
