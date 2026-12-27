import "server-only";
import { formatPaise } from "@/config/catalog";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { insertLead } from "@/lib/forms/persist";
import { newTicketRef } from "@/lib/support/ticket-ref";
import { phoneDigits } from "@/lib/forms/earlier";
import { siteUrl } from "@/lib/payments/checkout";
import { CANONICAL_13_STAGES, type StageKey } from "@/lib/engagements/types";
import { due, stateText, type ServiceOrder } from "@/lib/orders/rules";
import { istTime, orderUrl } from "@/lib/orders/service";
import { sendCard, type InboundMessage } from "./channels";
import { clientQuestion } from "./client-desk-pure";

interface Project { engagement_ref: string; project_title: string | null; current_stage: string; status: string; id: string }
const APPLICATION: Record<string, string> = { new: "is with our team and has not been read yet", contacted: "is being read", qualified: "is being read", shortlisted: "is on the short list", interview: "is at the interview step", hired: "was successful. Congratulations!", won: "was successful. Congratulations!", rejected: "was not successful this time. Thank you for your interest", lost: "was not successful this time. Thank you for your interest" };

/**
 * Clients and applicants ask about their own things on WhatsApp: "how is my project", "what do I have to pay",
 * "I have a problem", "my application". The number comes from WhatsApp itself, so it proves who is asking.
 * False: this person is not known, or asked something else.
 */
export async function runClientDesk(msg: InboundMessage): Promise<boolean> {
  if (msg.channel !== "whatsapp") return false;
  const q = clientQuestion(msg.text);
  if (!q) return false;
  const digits = phoneDigits(msg.chatId), like = `%${[...digits].join("%")}`;
  const same = (p: string | null) => phoneDigits(p ?? "") === digits;
  const say = (text: string, button?: string, url?: string) => sendCard(msg.channel, msg.chatId, { text, button, url });

  if (q === "application") {
    const rows = ((await must(supabaseAdmin.from("contact_leads").select("project_type, phone, pipeline_stage, created_at").eq("source", "careers").ilike("phone", like).order("created_at", { ascending: false }).limit(5))) ?? []).filter((r: { phone: string | null }) => same(r.phone));
    if (!rows.length) return false;
    const r = rows[0], role = String(r.project_type ?? "your role").replace(/^Jobs — /, "");
    return say(`Your application for **${role}** ${APPLICATION[String(r.pipeline_stage ?? "new")] ?? "is being read"}. If you have a question, just write it here, and our hiring team reads it.`);
  }
  const [orderRows, projectRows] = await Promise.all([
    must(supabaseAdmin.from("service_orders").select("*").eq("chat_id", msg.chatId).in("status", ["sent", "accepted", "repaired", "paid"]).order("created_at", { ascending: false }).limit(10)),
    must(supabaseAdmin.from("client_engagements").select("id, engagement_ref, project_title, current_stage, status, contact_phone").ilike("contact_phone", like).order("created_at", { ascending: false }).limit(5)),
  ]);
  const orders = ((orderRows ?? []) as ServiceOrder[]).filter((o) => o.kind !== "meeting" || o.status !== "paid"), projects = ((projectRows ?? []) as Array<Project & { contact_phone: string | null }>).filter((p) => same(p.contact_phone));
  if (!orders.length && !projects.length) return false;

  if (q === "problem") {
    if (msg.text.trim().split(/\s+/).length < 4) return say("I am sorry to hear that. Please describe the problem in one message: what does not work, and where? I open a ticket at once.");
    const ref = newTicketRef(), about = projects[0]?.project_title || orders[0]?.title || "WhatsApp";
    const { data: who } = projects[0] ? await supabaseAdmin.from("client_engagements").select("contact_name, contact_email").eq("id", projects[0].id).maybeSingle() : { data: null };
    const name = who?.contact_name || orders[0]?.customer_name || msg.senderName || "Client", email = who?.contact_email || orders[0]?.customer_email || `whatsapp-${msg.chatId}@chat.invalid`;
    const stored = await insertLead("support_tickets", { ticket_ref: ref, component: "other", subject: `[High] ${about}`.slice(0, 200), message: `From: ${name} (WhatsApp +${msg.chatId})\n\n${msg.text}`, status: "Open", requester_name: name, requester_email: email, priority: "High", source: "web-form", page_url: "/admin/inbox" });
    if (!stored.ok) return false;
    const { notifyFounder } = await import("./founder");
    await notifyFounder({ kind: "support", ticketRef: ref, name, subject: `${about}: “${msg.text.slice(0, 200)}”` }, `support:${ref}`);
    return say(`I have opened the ticket **${ref}**. Vikash has it already, and you get an answer here within 24 hours.`);
  }
  if (q === "payment") {
    const open = orders.find((o) => due(o));
    if (open) return say(`**${open.title}**\nOpen now: **${formatPaise(due(open)!.paise)}**. The invoice and the receipt come by email.`, `Pay ${formatPaise(due(open)!.paise)}`, orderUrl(open));
    for (const p of projects) {
      const r = await must(supabaseAdmin.from("engagement_payment_requests").select("secure_token, total_payable_paise, milestone_title, expires_at, status").eq("engagement_id", p.id).not("status", "in", "(approved,cancelled,rejected)").order("created_at", { ascending: false }).limit(1).maybeSingle());
      if (r && Date.parse(r.expires_at) > Date.now()) return say(`**${p.project_title || r.milestone_title}**\nOpen now: **${formatPaise(Number(r.total_payable_paise))}** for ${r.milestone_title}. The invoice and the receipt come by email.`, `Pay ${formatPaise(Number(r.total_payable_paise))}`, `${siteUrl()}/payment/${r.secure_token}`);
    }
    return say("Nothing is open to pay at the moment. Your invoices and receipts are in your mailbox.");
  }
  const p = projects[0], o = orders[0];
  if (p) {
    const stage = CANONICAL_13_STAGES[p.current_stage as StageKey];
    return say(`**${p.project_title || "Your project"}**\nStep ${stage?.ordinal ?? "-"} of 13: ${stage?.shortTitle ?? p.current_stage}.\n\nYour project page shows every step and what comes next.`, "Open my project", `${siteUrl()}/engagement/${p.engagement_ref}`);
  }
  return say(`**${o.title}**\n${o.status === "accepted" ? "We are working on it. You get a message here as soon as it works." : o.status === "paid" ? "Everything is finished and paid. Thank you!" : stateText(o, istTime)}`, "Open my order", orderUrl(o));
}
