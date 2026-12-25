/**
 * Browser & Node Tamper-Evident SHA-256 Canonical Hashing for Digital Agreements
 * Any post-signature mutation in clauses or signer metadata changes the digest immediately.
 */

export interface CanonicalAgreementPayload {
  referenceCode: string;
  agreementType: string;
  effectiveDate: string;
  recipientEmail: string;
  clauses: Array<{ id: string; number: string; title: string; body: string; bullets?: string[]; table?: { headers: string[]; rows: string[][] } }>;
}

export function canonicalizeAgreementJson(payload: CanonicalAgreementPayload): string {
  const normalized = {
    agreementType: payload.agreementType,
    clauses: payload.clauses.map((c) => ({
      body: c.body.trim(),
      id: c.id.trim(),
      number: c.number.trim(),
      title: c.title.trim(),
      // The points and tables are part of the text, so a change in them must break the seal too.
      ...(c.bullets?.length ? { points: c.bullets.map((item) => item.trim()) } : {}),
      ...(c.table ? { table: { headers: c.table.headers, rows: c.table.rows } } : {}),
    })),
    effectiveDate: payload.effectiveDate.trim(),
    recipientEmail: payload.recipientEmail.trim().toLowerCase(),
    referenceCode: payload.referenceCode.trim(),
  };
  return JSON.stringify(normalized);
}

export async function computeAgreementSha256Hex(payload: CanonicalAgreementPayload): Promise<string> {
  const canonical = canonicalizeAgreementJson(payload);
  const bytes = new TextEncoder().encode(canonical);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
