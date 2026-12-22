import { z } from "zod";

/**
 * Pure parts of the founder's action commands on WhatsApp / Instagram:
 * which messages might be commands, the plan schema the model must return,
 * and picking the right person from the leads list.
 */

const EMAIL = z.string().trim().email().max(254);

export const FounderPlan = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("send_email"),
    to_name: z.string().trim().max(120).optional().nullable(),
    to_email: EMAIL.optional().nullable(),
    subject: z.string().trim().min(3).max(180),
    body: z.string().trim().min(10).max(6000),
  }),
  z.object({
    action: z.literal("send_message"),
    channel: z.enum(["whatsapp", "instagram"]),
    to_name: z.string().trim().max(120).optional().nullable(),
    to_phone: z.string().trim().max(20).optional().nullable(),
    text: z.string().trim().min(2).max(3500),
  }),
  z.object({
    action: z.literal("update_lead"),
    to_name: z.string().trim().min(2).max(120),
    stage: z.enum(["new", "contacted", "qualified", "proposal", "won", "lost", "shortlisted", "interview", "hired", "rejected"]),
    note: z.string().trim().max(500).optional().nullable(),
  }),
  z.object({ action: z.literal("read_resume"), to_name: z.string().trim().min(2).max(120) }),
  z.object({ action: z.literal("health_check") }),
  z.object({ action: z.literal("none") }),
]);
export type FounderPlan = z.infer<typeof FounderPlan>;

/** Cheap pre-filter so ordinary questions don't pay for the planning call. */
export function looksLikeFounderAction(text: string): boolean {
  return /\b(send|mail|email|e-mail|message|msg|whatsapp|dm|reply|inform|tell|notify|update|mark|move|shortlist|reject|hire|resume|cv|status|down|error|errors|bug|bugs|broken|working|health|uptime|server|site|website|cli|mcp|connector|anuppu|anupu|anuppunga|sollu|sollunga|check)\b|அனுப்பு|மெயில்|சொல்லு/i.test(
    text,
  );
}

/** Pull the JSON object out of a model reply (it may wrap it in a code fence). */
export function parseFounderPlan(raw: string): FounderPlan {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return { action: "none" };
  try {
    const parsed = FounderPlan.safeParse(JSON.parse(raw.slice(start, end + 1)));
    return parsed.success ? parsed.data : { action: "none" };
  } catch {
    return { action: "none" };
  }
}

export type PersonRow = { id: string; name: string | null; email: string | null; phone: string | null; source: string | null; created_at: string };

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** Rows whose name matches: exact full name first, then every typed word appearing in the name. Newest first. */
export function matchPeople(rows: readonly PersonRow[], name: string): PersonRow[] {
  const want = norm(name);
  if (!want) return [];
  const words = want.split(" ");
  const exact = rows.filter((r) => norm(r.name ?? "") === want);
  const found = exact.length ? exact : rows.filter((r) => {
    const have = norm(r.name ?? "").split(" ");
    return words.every((w) => have.some((h) => h.startsWith(w)));
  });
  // Same person applying twice: keep the newest row per email/phone.
  const seen = new Set<string>();
  return [...found]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .filter((r) => {
      const key = (r.email || r.phone || r.id).toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** Digits of an Indian or international number for WhatsApp ("+91 98765 43210" → "919876543210"). */
export function waNumber(raw: string | null | undefined): string | null {
  const d = (raw ?? "").replace(/\D+/g, "");
  if (d.length === 10) return `91${d}`;
  if (d.length >= 11 && d.length <= 15) return d;
  return null;
}

export const PLANNER_PROMPT = [
  "You turn the founder's chat message into ONE action as strict JSON. Output only the JSON object, nothing else.",
  'Actions: {"action":"send_email","to_name":string|null,"to_email":string|null,"subject":string,"body":string}',
  '{"action":"send_message","channel":"whatsapp"|"instagram","to_name":string|null,"to_phone":string|null,"text":string}',
  '{"action":"update_lead","to_name":string,"stage":"new"|"contacted"|"qualified"|"proposal"|"won"|"lost"|"shortlisted"|"interview"|"hired"|"rejected","note":string|null}',
  '{"action":"read_resume","to_name":string}',
  '{"action":"health_check"}  — when he asks whether the website, a page, the server, API, CLI, MCP or connectors are down, broken or have errors.',
  '{"action":"none"}  — for questions, reports (leads today, payments…), greetings or anything that is not one of the actions.',
  "For send_email: write a complete, polished, professional email body in English on behalf of Vikash Saravanan, Founder & CEO, Logic Intelligence Technologies, from what he asked (greeting with the recipient's first name, clear message, warm close, no signature block — it is added automatically). Subject: short and specific.",
  "For send_message: write the exact message text to send, polite and professional, in the language he asked for (default English).",
  "Never invent an email address or phone number; only copy one he typed.",
].join("\n");
