import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AgreementSigning, type AgreementView } from "@/components/agreements/AgreementSigning";
import { SigningFooter } from "@/components/agreements/SigningFooter";
import { COMPANY } from "@/config/company";
import { agreementClauses } from "@/lib/agreements/agreement-clauses";
import { companyRole } from "@/lib/agreements/agreement-file";
import { getDigitalAgreementByToken, recordDigitalAgreementView } from "@/lib/agreements/db";
import { getExtendedAgreement } from "@/lib/agreements/extended-catalog";
import { founderConfirmation } from "@/lib/agreements/founder-agreement";
import { partyImageKind } from "@/lib/agreements/party-image";
import { readPartyImage } from "@/lib/agreements/party-image-store";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Digital Agreement | Logic Intelligence Technologies", robots: { index: false, follow: false } };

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

  // Shows "Opened" in Admin, Digital Agreements (link scanners are ignored).
  // Admin opens the link with ?preview=1, which is not counted.
  if (preview !== "1") {
    await recordDigitalAgreementView(token, (await headers()).get("user-agent"));
  }

  const pictureKind = partyImageKind(record);
  const supabase = await createServerClient();
  const [{ data: { user } }, picture] = await Promise.all([
    supabase.auth.getUser(),
    pictureKind ? readPartyImage(record.id) : null,
  ]);
  const withCsc = /coimbatore startup community|csc circle/i.test(record.recipient_org);
  const org = /^individual$/i.test(record.recipient_org.trim()) ? "" : record.recipient_org;

  const clauses = agreementClauses(record);

  const view: AgreementView = {
    token,
    referenceCode: record.reference_code,
    title: record.title || def.title,
    eyebrow: `${def.code} · ${def.categoryLabel}`,
    subtitle: def.subtitle,
    effectiveDate: record.effective_date,
    recipientName: record.recipient_name,
    recipientEmail: record.recipient_email,
    recipientOrg: org,
    recipientRole: record.recipient_role,
    companyRole: companyRole(record.agreement_type),
    // A signed agreement always shows the exact text that was signed.
    clauses,
    confirmation: record.agreement_type === "founder-ceo-agreement" ? founderConfirmation(clauses.length, "I") : undefined,
    logos: [
      { name: COMPANY.legalName, src: "/images/logos/circular/lit-company-256.png" },
      ...(withCsc ? [{ name: "Coimbatore Startup Community", src: "/images/logos/products/csc.webp" }] : []),
    ],
    pictureKind,
    picture: picture ? `data:image/png;base64,${picture.toString("base64")}` : null,
    signed:
      record.status === "signed" && record.signed_name && record.signed_at_utc && record.sha256_hash
        ? { name: record.signed_name, role: record.signed_role || record.recipient_role, org: record.signed_org || org, at: record.signed_at_utc, seal: record.sha256_hash }
        : null,
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-gradient-to-b from-sky-50 via-[#F8FBFE] to-white print:min-h-0 print:bg-white">
      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-12 print:p-0">
        <AgreementSigning agreement={view} currentUserEmail={user?.email ?? null} loginHref={`/login?next=${encodeURIComponent(`/agreement/${token}`)}`} />
      </main>
      <SigningFooter />
    </div>
  );
}
