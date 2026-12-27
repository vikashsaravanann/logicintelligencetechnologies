/** The letters of Admin › Leads Sheet. */
import { COMPANY } from "@/config/company";
import { Ctx, plain, type Letter, type LetterBase, type LetterInput } from "./kit";
import { two } from "./two";
import { three } from "./three";
import { four } from "./four";
import { simple } from "./simple";
import { draft, paidAfterwards, showDay, type Lead, type MessageStep } from "../logic";

export type TemplateId = "two" | "three" | "four" | "simple";
export const TEMPLATES: ReadonlyArray<{ id: TemplateId; name: string; note: string }> = [
  { id: "two", name: "LIT Template Two", note: "Pink frame, handwriting, stickers" },
  { id: "three", name: "LIT Template Three", note: "Blue frame, warm photos, wine red" },
  { id: "four", name: "LIT Template Four", note: "Brown frame, folders, stamps" },
  { id: "simple", name: "Simple letter", note: "Looks like a mail from person to person" },
];
const RENDER: Record<TemplateId, (ctx: Ctx) => string> = { two, three, four, simple };
export const isTemplate = (id: string): id is TemplateId => Object.hasOwn(RENDER, id);

/** The facts of one business, ready for every template. */
export function letterBase(lead: Lead, step: MessageStep, tanglish = false, shot: string | null = null): LetterBase {
  const d = draft(lead, step, tanglish);
  return {
    business: lead.name, website: lead.website || "your website", domain: lead.website || "your website",
    found: "", fault: lead.fault === "Other" || !lead.fault ? "a small fault" : lead.topic ?? lead.fault,
    price: lead.price_now ?? "", duration: lead.duration ?? "", checkedOn: showDay(lead.recheck === "Still there" && lead.recheck_on ? lead.recheck_on : lead.looked_on ?? lead.checked_on) || "this week",
    // Whoever answers with a number wants WhatsApp: that is the consent that Meta asks for.
    message: [...d.paragraphs, ...(lead.country === "IN" && step <= 2 ? [tanglish && step === 1 ? "WhatsApp-la venum-na, unga mobile number-a reply pannunga. Picture anga varum." : "Do you prefer WhatsApp? Answer with your mobile number, and the picture comes there."] : [])].join("\n\n"), subject: d.subject, foreign: lead.country !== "IN", paidAfter: paidAfterwards(lead.price_now), shot, showShot: step === 4 && !!shot,
    answer: step === 4 ? "Yes, please start with the repair." : "Yes, please send me the picture.", button: step === 4 ? "Yes, start" : "Yes, send it",
    source: /openstreetmap/i.test(lead.email_source ?? "") ? "in the public map OpenStreetMap" : lead.website ? `on your website ${lead.website}` : "on your website",
  };
}

export function renderLetter(id: TemplateId, input: LetterInput): Letter {
  const ctx = new Ctx(input);
  const html = RENDER[id](ctx);
  const subject = (input.values.subject ?? input.base.subject).replace(/\s+/g, " ").trim();
  const message = plain(input.values.message ?? input.base.message).trim();
  const text = [message, `${plain(input.values.bye ?? "Kind regards,")}\n${COMPANY.founder.name}\n${COMPANY.founder.title}, ${COMPANY.displayName}\n${COMPANY.address}\n${COMPANY.phone} | ${COMPANY.emails.hello}\n${COMPANY.websiteUrl}`, `If you do not want to hear from me, answer "no" or unsubscribe here: ${input.unsubscribe}`].join("\n\n");
  return { html, text, subject, slots: ctx.slots };
}
export * from "./kit";
