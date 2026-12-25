import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { calculateEngagementFinancials } from "@/lib/engagements/financials";
import { priceLines, PROPOSAL_TERMS } from "@/lib/engagements/proposal-document";
import { generateProposalPdf } from "@/lib/pdf/proposal-pdf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** The proposal behind a private link as a PDF. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!token || token.length < 8 || token.length > 64) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!(await rateLimit(`proposal-pdf:${clientIp(req)}`, 30, 10 * 60_000))) {
    return NextResponse.json({ error: "Too many requests. Please try again in a few minutes." }, { status: 429 });
  }
  const { data: p } = await supabaseAdmin.from("proposals").select("*").eq("secure_token", token).maybeSingle();
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const inRupees = (p.currency ?? "INR") === "INR";
  const lines = Number(p.pricing) > 0 && inRupees ? priceLines(calculateEngagementFinancials(Number(p.pricing))) : null;
  const items = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v.trim() !== "") : []);
  const other = Number(p.pricing) > 0 && !inRupees ? `${p.currency} ${Number(p.pricing).toLocaleString("en-US")}` : null;
  const reference = p.reference || "LIT-PROPOSAL";
  const pdf = await generateProposalPdf({
    reference,
    projectTitle: p.title,
    issuedOn: p.sent_at ?? p.created_at,
    validUntil: p.expires_at ?? undefined,
    timeline: p.timeline ?? undefined,
    client: { company: p.client_company ?? "", contact: p.client_name, email: p.client_email },
    paragraphs: [],
    scope: items(p.scope),
    deliverables: items(p.deliverables).map((title, i) => ({ id: String(i + 1), title, description: "", format: "", acceptance: "" })),
    price: lines ?? (other ? { rows: [["Price", other]], total: other, payments: [] } : null),
    terms: p.terms ? String(p.terms).split(/\n+/).filter(Boolean) : PROPOSAL_TERMS,
    accepted: p.status === "Approved" && p.approved_at ? { name: p.signer_name ?? p.client_name, at: p.approved_at } : null,
  });
  return new NextResponse(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${reference}.pdf"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
