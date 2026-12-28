import "server-only";
import { z } from "zod";
import { linkClientForEngagement } from "@/lib/engagements/client-link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";

export const contactSchema = z.object({
  business: z.string().trim().min(2, "Please write the business.").max(160),
  name: z.string().trim().min(2, "Please write the name.").max(120),
  email: z.string().trim().toLowerCase().email("Please write a correct email address.").max(254),
  phone: z.string().trim().max(30).refine((v) => v === "" || v.replace(/\D/g, "").length >= 8, "Please check the phone number."),
});
export type ProjectContact = z.input<typeof contactSchema>;

/**
 * Corrects the name, the business, the phone or the email address of a project. The address decides who can open the
 * project: with a new one the old client record is cut off in the same moment, and the project goes to the client of the
 * new address. The caller has checked that it is the founder. Safe to run twice.
 */
export async function changeProjectContact(id: string, contact: z.output<typeof contactSchema>): Promise<{ ok: boolean; text: string }> {
  const row = await must(supabaseAdmin.from("client_engagements").select("id, contact_email, client_id").eq("id", id).maybeSingle());
  if (!row) return { ok: false, text: "I could not find this project." };
  const moved = String(row.contact_email).trim().toLowerCase() !== contact.email;
  await must(supabaseAdmin.from("client_engagements").update({ company_name: contact.business, contact_name: contact.name, contact_email: contact.email, contact_phone: contact.phone || null, ...(moved ? { client_id: null } : {}), updated_at: new Date().toISOString() }).eq("id", id));
  if (!moved && row.client_id) return { ok: true, text: "The contact is saved." };
  const link = await linkClientForEngagement({ id, company_name: contact.business, contact_name: contact.name, contact_email: contact.email });
  return link.ok ? { ok: true, text: moved ? `Saved. Only ${contact.email} can open this project now.` : "The contact is saved." } : { ok: false, text: "The contact is saved, but the client record is missing. Please press save again." };
}
