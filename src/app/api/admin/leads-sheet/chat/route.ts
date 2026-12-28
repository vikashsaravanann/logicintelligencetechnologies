import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCapabilityApi } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/admin/audit";
import { phoneDigits } from "@/lib/leads-sheet/logic";
import { postWhatsApp, recordMessage, whatsAppOpen } from "@/lib/omnichannel/channels";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ leadId: z.string().min(3).max(160), text: z.string().trim().min(1).max(3500) });
const no = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

/** An answer that the founder writes himself, sent from the company number. */
export async function POST(request: Request) {
  const auth = await requireCapabilityApi(request, "outreach.manage");
  if (!auth.ok) return no(auth.status, auth.message);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return no(400, "Please write a message first.");
  const { data: lead } = await supabaseAdmin.from("outreach_leads").select("whatsapp, phone").eq("id", parsed.data.leadId).maybeSingle();
  const digits = phoneDigits(lead?.whatsapp || lead?.phone), to = digits.length === 10 ? `91${digits}` : digits;
  if (to.length < 11) return no(400, "This business has no WhatsApp number.");
  if (!(await whatsAppOpen(to))) return no(409, "WhatsApp allows your own words only for 24 hours after their last message. Use the button “WhatsApp” above, or write an email.");
  const sent = await postWhatsApp(to, { type: "text", text: { preview_url: false, body: parsed.data.text } });
  await recordMessage({ channel: "whatsapp", chat_id: to, direction: "out", body: parsed.data.text, status: sent.ok ? "sent" : "failed", provider_id: sent.id, sent_by: auth.session.userId });
  await recordAdminAction({ actor: { userId: auth.session.userId, email: auth.session.email, role: auth.session.role }, action: "leads.whatsapp_answer", capability: "outreach.manage", outcome: sent.ok ? "succeeded" : "failed", request });
  return sent.ok ? NextResponse.json({ ok: true }) : no(502, "WhatsApp did not take the message. Please try again in a minute.");
}
