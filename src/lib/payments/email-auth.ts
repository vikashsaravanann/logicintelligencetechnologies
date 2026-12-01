import { createHash } from "node:crypto";
import { promises as dns } from "node:dns";
import { dkimVerify } from "mailauth/lib/dkim/verify";
import { getApprovedDkimDomains, WATCHER_UPI_CONFIG } from "./watcher-config";

export type EmailAuthStatus = "authenticated" | "needs_review" | "untrusted" | "forged";

export interface EmailAuthResult {
  status: EmailAuthStatus;
  reasons: string[];
  dkimPass: boolean;
  spfPass: boolean;
  senderMatches: boolean;
  dmarcPass?: boolean;
  details: Record<string, unknown>;
}

type DnsResolver = (domain: string, rrtype: string) => Promise<string[][] | string[]>;

export interface RawEmailAuthOptions {
  approvedSigningDomains?: string[];
  resolver?: DnsResolver;
  dnsTimeoutMs?: number;
}

const EMAIL_AUTH_POLICY_VERSION = "lit-axis-dkim-v1";
const MAX_RAW_EMAIL_BYTES = 2 * 1024 * 1024;
const MAX_DKIM_SIGNATURES = 10;

export const AXIS_DOMAIN_PATTERN =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*(?:axis\.bank\.in|axisbank\.com)$/i;

export interface DkimSignatureRecord {
  result: "pass" | "fail" | "softfail" | "neutral" | "temperror" | "permerror" | "none";
  domain: string | null;
  identity: string | null;
  isDomainAligned: boolean;
  isIdentityAligned: boolean;
  isAligned: boolean;
}

function isAllowedDkimQuery(domain: string, approvedDomains: Set<string>): boolean {
  const normalized = domain.trim().toLowerCase().replace(/\.$/, "");
  return [...approvedDomains].some((approved) =>
    normalized.endsWith(`._domainkey.${approved}`)
  );
}

function createRestrictedResolver(approvedDomains: Set<string>, timeoutMs: number): DnsResolver {
  return async (domain, rrtype) => {
    if (rrtype.toUpperCase() !== "TXT" || !isAllowedDkimQuery(domain, approvedDomains)) {
      const error = new Error("DKIM DNS query is outside the approved signing-domain allowlist");
      Object.assign(error, { code: "ENOTFOUND" });
      throw error;
    }

    return await Promise.race([
      dns.resolveTxt(domain),
      new Promise<never>((_, reject) => {
        const timer = setTimeout(() => {
          const error = new Error("DKIM DNS lookup timed out");
          Object.assign(error, { code: "ETIMEOUT" });
          reject(error);
        }, timeoutMs);
        timer.unref?.();
      }),
    ]);
  };
}

/**
 * Independently verifies DKIM signatures directly over untouched RFC 822 bytes.
 */
export async function verifyRawEmailAuthentication(
  rawMessage: string | Buffer | Uint8Array,
  options: RawEmailAuthOptions = {}
): Promise<EmailAuthResult> {
  const raw = Buffer.isBuffer(rawMessage) ? rawMessage : Buffer.from(rawMessage);
  const reasons: string[] = [];
  const approvedDomains = new Set(
    (options.approvedSigningDomains ?? getApprovedDkimDomains())
      .map((domain) => domain.trim().toLowerCase())
      .filter(Boolean)
  );

  if (raw.byteLength === 0 || raw.byteLength > MAX_RAW_EMAIL_BYTES) {
    return {
      status: "untrusted",
      reasons: ["Raw message is empty or exceeds the verification size limit"],
      dkimPass: false,
      spfPass: false,
      senderMatches: false,
      details: { policyVersion: EMAIL_AUTH_POLICY_VERSION, rawBytes: raw.byteLength },
    };
  }

  const signatureCount = (raw.toString("latin1").match(/^DKIM-Signature:/gim) ?? []).length;
  if (signatureCount === 0) {
    return {
      status: "needs_review",
      reasons: ["Message has no DKIM signature"],
      dkimPass: false,
      spfPass: false,
      senderMatches: false,
      details: { policyVersion: EMAIL_AUTH_POLICY_VERSION, signatureCount },
    };
  }
  if (signatureCount > MAX_DKIM_SIGNATURES) {
    return {
      status: "untrusted",
      reasons: ["Message exceeds the DKIM signature count limit"],
      dkimPass: false,
      spfPass: false,
      senderMatches: false,
      details: { policyVersion: EMAIL_AUTH_POLICY_VERSION, signatureCount },
    };
  }

  if (approvedDomains.size === 0) {
    return {
      status: "needs_review",
      reasons: ["No approved Axis Bank DKIM signing domain is configured"],
      dkimPass: false,
      spfPass: false,
      senderMatches: false,
      details: { policyVersion: EMAIL_AUTH_POLICY_VERSION, signatureCount },
    };
  }

  try {
    const verification = await dkimVerify(raw, {
      strict: true,
      rejectRsaSha1: true,
      minBitLength: 2048,
      resolver:
        options.resolver ??
        createRestrictedResolver(approvedDomains, options.dnsTimeoutMs ?? 3_000),
    });

    const expectedSender = WATCHER_UPI_CONFIG.BANK_ALERT_SENDER.toLowerCase();
    const normalizedFrom = verification.headerFrom.map((value) => value.toLowerCase());
    const senderMatches =
      verification.fromFields === 1 &&
      verification.fromSyntax === "valid" &&
      normalizedFrom.length === 1 &&
      normalizedFrom[0] === expectedSender;

    if (!senderMatches) {
      return {
        status: "untrusted",
        reasons: ["RFC 5322 From identity does not strictly match the approved Axis Bank sender"],
        dkimPass: false,
        spfPass: false,
        senderMatches: false,
        details: {
          policyVersion: EMAIL_AUTH_POLICY_VERSION,
          fromFields: verification.fromFields,
          fromSyntax: verification.fromSyntax,
          headerFrom: normalizedFrom,
        },
      };
    }

    const relevant = verification.results.filter((result) =>
      approvedDomains.has((result.signingDomain ?? "").toLowerCase())
    );
    const failedRelevant = relevant.filter((result) =>
      ["fail", "permerror", "policy"].includes(result.status.result)
    );
    if (failedRelevant.length > 0) {
      return {
        status: "forged",
        reasons: ["An approved-domain DKIM signature failed cryptographic verification"],
        dkimPass: false,
        spfPass: false,
        senderMatches: true,
        details: {
          policyVersion: EMAIL_AUTH_POLICY_VERSION,
          signatures: failedRelevant.map((result) => ({
            domain: result.signingDomain,
            selector: result.selector,
            result: result.status.result,
          })),
        },
      };
    }

    const passing = relevant.filter(
      (result) =>
        result.status.result === "pass" &&
        Boolean(result.status.aligned) &&
        !result.status.testing &&
        !result.canonBodyLengthLimited &&
        (result.status.underSized ?? 0) === 0 &&
        result.signatureTimeValid !== false
    );

    if (passing.length === 0) {
      const unrelatedPass = verification.results.some(
        (result) => result.status.result === "pass" && !relevant.includes(result)
      );
      reasons.push(
        unrelatedPass
          ? "DKIM passed only for an unapproved signing domain"
          : "No approved, aligned, full-body DKIM signature passed"
      );
      return {
        status: unrelatedPass ? "untrusted" : "needs_review",
        reasons,
        dkimPass: false,
        spfPass: false,
        senderMatches: true,
        details: {
          policyVersion: EMAIL_AUTH_POLICY_VERSION,
          signatures: verification.results.map((result) => ({
            domain: result.signingDomain,
            selector: result.selector,
            result: result.status.result,
            aligned: result.status.aligned,
            testing: result.status.testing,
            fullBody: !result.canonBodyLengthLimited,
          })),
        },
      };
    }

    const accepted = passing[0];
    return {
      status: "authenticated",
      reasons: [],
      dkimPass: true,
      spfPass: false,
      senderMatches: true,
      dmarcPass: true,
      details: {
        policyVersion: EMAIL_AUTH_POLICY_VERSION,
        verifiedAt: new Date().toISOString(),
        signingDomain: accepted.signingDomain,
        selector: accepted.selector,
        keyRecordHash: accepted.rr
          ? createHash("sha256").update(accepted.rr).digest("hex")
          : null,
        algorithm: accepted.algo,
        canonicalization: accepted.format,
        signatureTimeValid: accepted.signatureTimeValid,
      },
    };
  } catch (error) {
    reasons.push(error instanceof Error ? error.message : "DKIM verification failed");
    return {
      status: "needs_review",
      reasons,
      dkimPass: false,
      spfPass: false,
      senderMatches: false,
      details: { policyVersion: EMAIL_AUTH_POLICY_VERSION },
    };
  }
}

export function isAxisDomainAligned(domainOrEmail: string | null | undefined): boolean {
  if (!domainOrEmail || typeof domainOrEmail !== "string") return false;
  const cleaned = domainOrEmail.trim().toLowerCase().replace(/^<|>$/g, "");
  const atIdx = cleaned.lastIndexOf("@");
  const domain = atIdx !== -1 ? cleaned.slice(atIdx + 1) : cleaned;
  return AXIS_DOMAIN_PATTERN.test(domain);
}

export function extractMailboxAddress(headerValue: string): string | null {
  if (!headerValue || typeof headerValue !== "string") return null;
  let inQuote = false;
  let commaCount = 0;
  for (let i = 0; i < headerValue.length; i++) {
    if (headerValue[i] === '"' && (i === 0 || headerValue[i - 1] !== "\\")) {
      inQuote = !inQuote;
    } else if (headerValue[i] === "," && !inQuote) {
      commaCount++;
    }
  }
  if (commaCount > 0) return null;

  const angleMatches = [...headerValue.matchAll(/<([^>]+)>/g)];
  if (angleMatches.length > 1) return null;

  let cleaned = headerValue;
  while (/\([^()]*\)/.test(cleaned)) {
    cleaned = cleaned.replace(/\([^()]*\)/g, " ");
  }
  cleaned = cleaned.trim();

  const candidate = (angleMatches.length === 1 ? angleMatches[0][1] : cleaned).trim().toLowerCase();
  const valid = candidate.match(/^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+@([a-z0-9.-]+\.[a-z]{2,})$/i);
  return valid ? valid[0].toLowerCase() : null;
}

export function verifyEmailAuthentication(
  headers: Record<string, string | string[] | undefined>
): EmailAuthResult {
  const getHeader = (key: string): string | string[] | undefined =>
    headers[key.toLowerCase()] ?? headers[key];

  const fromRaw = getHeader("from");
  const senderRaw = getHeader("sender");
  const authResultsRaw = getHeader("authentication-results");

  const from = Array.isArray(fromRaw) ? fromRaw[0] || "" : typeof fromRaw === "string" ? fromRaw : "";
  const sender = Array.isArray(senderRaw) ? senderRaw[0] || "" : typeof senderRaw === "string" ? senderRaw : "";

  const reasons: string[] = [];
  const expectedSender = WATCHER_UPI_CONFIG.BANK_ALERT_SENDER.toLowerCase();
  const parsedFrom = extractMailboxAddress(from);
  const parsedSender = sender && sender.trim() ? extractMailboxAddress(sender) : null;
  const senderMatches = parsedFrom === expectedSender && (!sender.trim() || parsedSender === expectedSender);

  if (!senderMatches) {
    reasons.push(`Parsed sender (${parsedFrom || from}) does not match ${expectedSender}`);
    return {
      status: "untrusted",
      reasons,
      dkimPass: false,
      spfPass: false,
      senderMatches: false,
      details: { from, sender, parsedFrom, parsedSender },
    };
  }

  const topmostAuthResults = Array.isArray(authResultsRaw)
    ? authResultsRaw[0] || ""
    : typeof authResultsRaw === "string"
      ? authResultsRaw.split(/\r?\n(?=[^\s])/)[0]
      : "";

  let dkimPass = false;
  let spfPass = false;
  let hasExplicitFailure = false;
  let isAppleOrIcloud = false;

  if (topmostAuthResults) {
    const stripped = topmostAuthResults.replace(/\([^()]*\)/g, " ").trim();
    const semiIdx = stripped.indexOf(";");
    if (semiIdx !== -1) {
      const mtaToken = stripped.slice(0, semiIdx).trim().split(/\s+/)[0].toLowerCase();
      isAppleOrIcloud = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*(?:apple\.com|icloud\.com)$/i.test(mtaToken);
      if (!isAppleOrIcloud) {
        return {
          status: "untrusted",
          reasons: [`Authentication-Results MTA (${mtaToken}) is not trusted Apple/iCloud boundary infrastructure`],
          dkimPass: false,
          spfPass: false,
          senderMatches: true,
          details: { from, mtaToken },
        };
      }
      const clauses = stripped.slice(semiIdx + 1).split(";").map((c) => c.trim()).filter(Boolean);
      for (const clause of clauses) {
        const dm = clause.match(/\bdkim\s*=\s*(pass|fail|permerror|temperror|softfail|neutral|none)\b/i);
        if (dm) {
          const dom = clause.match(/\bheader\.d\s*=\s*(?:"([^"]+)"|([a-zA-Z0-9.-]+))/i);
          const aligned = Boolean((dom?.[1] || dom?.[2]) && AXIS_DOMAIN_PATTERN.test((dom?.[1] || dom?.[2])!));
          if (dm[1].toLowerCase() === "pass" && aligned) dkimPass = true;
          else if (["fail", "permerror", "temperror"].includes(dm[1].toLowerCase())) hasExplicitFailure = true;
        }
        const sm = clause.match(/\bspf\s*=\s*(pass|fail|softfail)\b/i);
        if (sm) {
          if (sm[1].toLowerCase() === "pass") spfPass = true;
          else hasExplicitFailure = true;
        }
      }
    }
  } else {
    reasons.push("No Authentication-Results header present");
  }

  let status: EmailAuthStatus = "needs_review";
  if (hasExplicitFailure) status = "forged";
  else if (dkimPass && spfPass && isAppleOrIcloud) status = "authenticated";

  return { status, reasons, dkimPass, spfPass, senderMatches, details: { from, sender } };
}
