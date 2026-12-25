import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { logicModel } from "@/config/logic-models";
import { streamReply } from "@/lib/logic/providers";
import { companyDigest, sharedKnowledge, topicDetail } from "@/lib/logic/knowledge";
import { sendEmail } from "@/lib/email/send-email";
import AdminGenericEmail from "@/emails/admin-generic-email";
import { COMPANY } from "@/config/company";
import { canAutoAnswer, parseAutoAnswer, type TicketInput } from "./auto-answer-pure";

export type AutoAnswerTicket = TicketInput & Readonly<{ id: string; ticketRef: string; name: string; email: string }>;

/**
 * Logic Super Intelligence answers a simple support question from LIT's own
 * knowledge, emails the customer and closes the ticket. Anything else is left
 * open for the founder (who already got the WhatsApp/Instagram/email alert).
 * Returns what happened. Never throws.
 */
export async function autoAnswerTicket(t: AutoAnswerTicket): Promise<"answered" | "human"> {
  try {
    if (!canAutoAnswer(t)) return "human";
    const question = `${t.subject}\n\n${t.message}`.slice(0, 4000);
    const m = logicModel("core");
    const system = [
      "You are Logic Super Intelligence answering a support ticket for Logic Intelligence Technologies (LIT).",
      "Decide whether the question can be answered completely and correctly from the facts below alone.",
      'Reply with JSON only: {"answerable": true|false, "answer": "..."}.',
      "If anything is missing, uncertain, account-specific, or needs a person, answer false.",
      "When true: answer in the customer's language, warmly and briefly, with exact prices and page links only when they appear in the facts. No invented links, no promises, no discounts.",
      companyDigest(),
      topicDetail(question, 2000),
      sharedKnowledge(question, 1500, 1),
    ].join("\n\n");
    let raw = "";
    for await (const ev of streamReply({ provider: "lit", model: m.id, system, turns: [{ role: "user", content: question }], engines: m.engines, effort: "low", maxOutput: 800 })) {
      if (ev.type === "text") raw += ev.text;
    }
    const verdict = parseAutoAnswer(raw);
    if (!verdict.answerable) return "human";

    const body = `${verdict.answer}\n\nIf this doesn't fully answer your question, just reply to this email and a person from our team will take over.\n\n— Logic Super Intelligence, ${COMPANY.displayName} Support (ticket ${t.ticketRef})`;
    await must(supabaseAdmin.from("support_ticket_messages").insert({
      ticket_id: t.id,
      sender_type: "agent",
      sender_name: "Logic Super Intelligence (automatic answer)",
      message: body,
    }));
    const sent = await sendEmail({
      to: t.email,
      from: "hello",
      replyTo: COMPANY.emails.support,
      subject: `Re: ${t.subject} (${t.ticketRef})`,
      category: "transactional",
      eventType: "support-auto-answer",
      idempotencyKey: `support:${t.id}:auto-answer`,
      react: AdminGenericEmail({ message: body }),
    });
    if (!sent.success) return "human";
    await supabaseAdmin.from("support_tickets").update({ status: "Resolved" }).eq("id", t.id);
    const { notifyFounder } = await import("@/lib/omnichannel/founder");
    await notifyFounder({ kind: "support", ticketRef: t.ticketRef, name: t.name, subject: `✅ Answered automatically and closed: ${t.subject}` }, `support-auto:${t.ticketRef}`);
    return "answered";
  } catch (err) {
    console.warn("[support-auto-answer] skipped:", err instanceof Error ? err.message : "unknown");
    return "human";
  }
}
