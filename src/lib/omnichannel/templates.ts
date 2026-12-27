import "server-only";
import { postWhatsApp, recordMessage } from "./channels";

/**
 * Messages that Meta has approved for us. They may go out after the 24 hours in which WhatsApp allows our own words.
 * Each one costs a little, so they are sent only while WHATSAPP_TEMPLATES is "on". Without it the email takes over.
 */
const TEMPLATES = {
  quotation: { name: "lit_quotation_ready", params: 3 },
  payment: { name: "lit_payment_reminder", params: 3 },
  repaired: { name: "lit_repair_finished", params: 3 },
  meeting: { name: "lit_meeting_reminder", params: 2 },
  agreement: { name: "lit_agreement_to_sign", params: 2 },
  started: { name: "lit_project_started", params: 3 },
  milestone: { name: "lit_milestone_ready", params: 2 },
  care: { name: "lit_care_plan_ends", params: 3 },
} as const;
export type TemplateKey = keyof typeof TEMPLATES;
export const templatesOn = () => process.env.WHATSAPP_TEMPLATES?.trim().toLowerCase() === "on";

/** `path` is the end of the link behind the button, for example the secret part of the order page. */
export async function sendTemplate(to: string, key: TemplateKey, values: readonly string[], path?: string): Promise<boolean> {
  const t = TEMPLATES[key];
  if (!templatesOn() || values.length !== t.params) return false;
  // Values may not contain new lines or long runs of spaces, and may not be empty.
  const clean = values.map((v) => v.replace(/\s+/g, " ").trim().slice(0, 200) || "-");
  const components = [{ type: "body", parameters: clean.map((text) => ({ type: "text", text })) }, ...(path ? [{ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: path }] }] : [])];
  const sent = await postWhatsApp(to, { type: "template", template: { name: t.name, language: { code: "en" }, components } });
  await recordMessage({ channel: "whatsapp", chat_id: to, direction: "out", body: `[${t.name}] ${clean.join(" · ")}`, status: sent.ok ? "sent" : "failed", provider_id: sent.id });
  return sent.ok;
}
