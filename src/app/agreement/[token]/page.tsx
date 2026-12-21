import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getDigitalAgreementByToken, recordDigitalAgreementView } from "@/lib/agreements/db";
import { getExtendedAgreement } from "@/lib/agreements/extended-catalog";
import ClientAgreementSignView from "./ClientAgreementSignView";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DigitalAgreementTokenPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { token } = await params;
  const { preview } = await searchParams;
  const record = await getDigitalAgreementByToken(token);
  if (!record) notFound();

  const def = getExtendedAgreement(record.agreement_type);
  if (!def) notFound();

  // Shows "Opened" in Admin → Digital Agreements (link scanners are ignored).
  // Admin opens the link with ?preview=1, which is not counted.
  if (preview !== "1") {
    await recordDigitalAgreementView(token, (await headers()).get("user-agent"));
  }

  // A signed agreement always shows the exact text that was signed.
  const clauses =
    record.status === "signed" && Array.isArray(record.signed_clauses) && record.signed_clauses.length
      ? record.signed_clauses
      : def.roleSpecificClauses({
    referenceCode: record.reference_code,
    recipientName: record.recipient_name,
    recipientEmail: record.recipient_email,
    recipientOrg: record.recipient_org,
    recipientRole: record.recipient_role,
    effectiveDate: record.effective_date,
    compensationOrFee: record.compensation_or_fee,
    customTerms: record.custom_terms,
  });

  // Signing is limited to the recipient, signed in with the email the agreement was sent to.
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const loginHref = `/login?next=${encodeURIComponent(`/agreement/${token}`)}`;

  const existingCertificate =
    record.status === "signed" && record.signed_name && record.signed_at_utc && record.sha256_hash
      ? {
          signedName: record.signed_name,
          signedRole: record.signed_role || record.recipient_role,
          signedOrg: record.signed_org || record.recipient_org,
          verifiedEmail: record.recipient_email,
          signedAtUtc: record.signed_at_utc,
          documentHashSha256: record.sha256_hash,
          consentCaptured: true,
        }
      : null;

  return (
    <ClientAgreementSignView
      token={token}
      referenceCode={record.reference_code}
      agreementType={def.type}
      eyebrow={`${def.code} · ${def.categoryLabel}`}
      title={def.title}
      subtitle={def.subtitle}
      effectiveDate={record.effective_date}
      recipientName={record.recipient_name}
      recipientEmail={record.recipient_email}
      recipientOrg={record.recipient_org}
      recipientRole={record.recipient_role}
      clauses={clauses}
      existingCertificate={existingCertificate}
      currentUserEmail={user?.email ?? null}
      loginHref={loginHref}
    />
  );
}
