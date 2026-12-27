import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCapabilityApi } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/admin/audit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/send-email";
import { isSuppressed } from "@/lib/email/suppression";
import { buildUnsubscribeUrl } from "@/lib/email/unsubscribe";
import { DAILY_EMAILS, STEP_COLUMN, emailStep, indiaToday, rupeesToPaise, type Lead, type MessageStep } from "@/lib/leads-sheet/logic";
import { SITE, isTemplate, letterBase, renderLetter } from "@/lib/leads-sheet/letters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const key = z.string().regex(/^[a-z0-9]{1,24}$/i);
const Body = z.object({
  leadId: z.string().min(3).max(160),
  step: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  template: z.string().refine(isTemplate),
  tanglish: z.boolean().default(false),
  values: z.record(key, z.string().max(6000)).refine((v) => Object.keys(v).length <= 90),
  pictures: z.record(key, z.object({ url: z.string().url().max(500), w: z.number().int().min(1).max(1400), h: z.number().int().min(1).max(2400) })).refine((v) => Object.keys(v).length <= 40),
  test: z.boolean().default(false),
});
const no = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

/** Pictures in a letter come from our own website or our own storage, never from anywhere else. */
function ours(url: string): boolean {
  const store = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  return url.startsWith(`${SITE}/email-assets/`) || (!!store && url.startsWith(`${store}/storage/v1/object/public/email-media/`));
}

/** Sends one letter to one business from Admin › Leads Sheet, or a test of it to the founder. */
export async function POST(request: Request) {
  const auth = await requireCapabilityApi(request, "outreach.manage");
  if (!auth.ok) return no(auth.status, auth.message);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return no(400, "The letter is not complete. Open it again and check the texts.");
  const { leadId, template, tanglish, values, pictures, test } = parsed.data;
  const step = parsed.data.step as MessageStep;
  if (!Object.values(pictures).every((p) => ours(p.url))) return no(400, "One picture has not been uploaded yet. Please try again.");

  const { data: row, error: readError } = await supabaseAdmin.from("outreach_leads").select("*").eq("id", leadId).maybeSingle();
  if (readError) return no(503, "The database does not answer. Nothing was sent. Please try again in a minute.");
  if (!row) return no(404, "This business is no longer in the sheet.");
  const lead = row as Lead;
  const to = test ? auth.session.email : lead.email;
  if (!to) return no(400, test ? "Your account has no email address." : "This business has no email address.");

  if (!test) {
    if (emailStep(lead) !== step) return no(409, "This message was already sent, or the business has answered in the meantime. Load the sheet again.");
    if (await isSuppressed(to, "marketing")) return no(409, "This address asked for no more emails. Nothing was sent.");
    const { count, error } = await supabaseAdmin.from("outreach_lead_messages").select("id", { count: "exact", head: true }).neq("status", "failed").gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
    if (error) return no(503, "The database does not answer. Nothing was sent. Please try again in a minute.");
    if ((count ?? 0) >= DAILY_EMAILS) return no(429, `${DAILY_EMAILS} letters went out in the last 24 hours. Go on tomorrow: this keeps your address out of the spam folder.`);
  }

  const unsubscribe = buildUnsubscribeUrl(to);
  if (!unsubscribe) return no(503, "The unsubscribe link could not be made. Nothing was sent.");
  const letter = renderLetter(template as Parameters<typeof renderLetter>[0], { base: letterBase(lead, step, tanglish, pictures.shot?.url ?? null), values, pictures, assets: `${SITE}/email-assets`, unsubscribe });
  if (!letter.subject || letter.text.length < 40) return no(400, "The letter needs a subject and a text.");

  let messageId: string | null = null;
  if (!test) {
    const { data, error } = await supabaseAdmin.from("outreach_lead_messages").insert({ lead_id: lead.id, step, template, to_email: to, subject: letter.subject, body_text: letter.text.slice(0, 20_000), status: "sending", sent_by: auth.session.userId }).select("id").single();
    // The unique index refuses a second copy, for example after a double click.
    if (error) return no(error.code === "23505" ? 409 : 503, error.code === "23505" ? "This message is already on its way." : "The letter could not be saved. Nothing was sent.");
    messageId = data.id as string;
  }

  // The founder writes the picture with the price himself: the automatic quotation does not go out as well.
  if (!test && step === 4) await supabaseAdmin.from("service_orders").update({ status: "stopped" }).eq("lead_id", lead.id).eq("kind", "repair").in("status", ["held", "ask"]);

  const result = await sendEmail({
    to, from: "vikash", replyTo: "hello", subject: test ? `[Test] ${letter.subject}` : letter.subject, prebuilt: { html: letter.html, text: letter.text },
    category: test ? "transactional" : "marketing", eventType: test ? "lead-letter-test" : "lead-letter", templateKey: `lit-template-${template}`,
    idempotencyKey: messageId ? `lead-letter:${messageId}` : undefined, allowFallbackSender: false,
  });
  if (!result.success || result.status === "suppressed") {
    if (messageId) await supabaseAdmin.from("outreach_lead_messages").update({ status: "failed", error: result.message.slice(0, 300) }).eq("id", messageId);
    return no(502, `The letter was not sent. ${result.message}`);
  }
  if (test) return NextResponse.json({ ok: true, to });

  const today = indiaToday();
  const change: Record<string, unknown> = { [STEP_COLUMN[step]]: today };
  if (step === 1) change.way = "Email";
  if (step === 4 && lead.quote_paise === null) change.quote_paise = rupeesToPaise(lead.price_now);
  await supabaseAdmin.from("outreach_lead_messages").update({ status: "sent", outbox_id: result.outboxId ?? null }).eq("id", messageId!);
  const { data: fresh, error: writeError } = await supabaseAdmin.from("outreach_leads").update(change).eq("id", lead.id).select("*").single();
  await recordAdminAction({ actor: { userId: auth.session.userId, email: auth.session.email, role: auth.session.role }, action: "leads.send_letter", capability: "outreach.manage", outcome: "succeeded", request });
  return NextResponse.json({ ok: true, to, lead: writeError ? { ...lead, ...change } : fresh });
}
