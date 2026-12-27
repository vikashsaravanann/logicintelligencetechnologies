/**
 * The answers of a customer about his website: what is allowed, how it is checked, and how it reads for the founder.
 * No network and no database here. A text that looks like a password or a key is refused, never stored.
 */
import { z } from "zod";
import { formatPaise } from "@/config/catalog";
import { BUILT, CODE, DOMAIN, HOST, NO_SECRET, looksSecret, type Intake } from "@/config/website-intake";
import { WEBSITE_REPAIRS, getWebsiteRepair, repairUsd } from "@/config/website-repair";

const oneOf = <T extends Record<string, string>>(o: T) => z.enum(Object.keys(o) as [keyof T & string, ...Array<keyof T & string>]).optional();
/** An empty field counts as "not answered". */
const words = (max: number) => z.string().trim().max(max, "Please write a little less.").refine((t) => !looksSecret(t), NO_SECRET).optional().transform((t) => t || undefined);
const FILE = /^[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm|mov)$/;

/** What can be asked on the order page: it helps us to start at once. */
export const Setup = z.object({
  built: oneOf(BUILT), host: oneOf(HOST), code: oneOf(CODE), domain: oneOf(DOMAIN),
  needBy: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose the day again.").or(z.literal("")).optional().transform((t) => t || undefined),
  approver: words(120),
});
export type SetupAnswers = z.infer<typeof Setup>;

/** "www.example.com/shop" → { url: "https://www.example.com/shop", site: "example.com" }. Null: this is not a website. */
export function siteAddress(text: string): { url: string; site: string } | null {
  const t = text.trim();
  if (!t || /\s/.test(t) || t.includes("@")) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`), host = u.hostname.toLowerCase();
    if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(host) || /\.(local|localhost|internal|invalid|test)$/.test(host)) return null;
    return { url: `${u.protocol}//${host}${u.port ? `:${u.port}` : ""}${u.pathname === "/" ? "" : u.pathname}`.slice(0, 400), site: host.replace(/^www\./, "") };
  } catch {
    return null;
  }
}

/** The form "Let us check your website". */
export const RepairIntake = Setup.extend({
  url: z.string().trim().min(4, "Please write the address of your website.").max(400).refine((t) => !!siteAddress(t), "This is not the address of a website. An example: www.yourshop.in"),
  problem: z.enum(["other", ...WEBSITE_REPAIRS.map((r) => r.slug)] as [string, ...string[]]).optional().default("other"),
  what: z.string().trim().min(5, "Please write in a few words what is broken.").max(1500).refine((t) => !looksSecret(t), NO_SECRET),
  steps: words(1000), since: words(120), error: words(600),
  files: z.array(z.string().regex(FILE)).max(3).optional(),
  country: z.string().regex(/^[A-Z]{2}$/).optional().default("IN"),
});
export interface Offer { price: string; work: string; time: string }

/** The answers as they are stored. For a fault from our price list the price is written next to them: a suggestion for the founder. */
export function storedIntake(i: z.infer<typeof RepairIntake>): Intake & { offer?: Offer } {
  const { url } = siteAddress(i.url)!, r = getWebsiteRepair(i.problem);
  const kept = Object.fromEntries(Object.entries({ ...i, url }).filter(([, v]) => v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)));
  return { ...kept, ...(r ? { offer: { price: i.country === "IN" ? formatPaise(r.pricePaise) : repairUsd(r.pricePaise), work: r.work, time: r.hours === null ? "1 to 2 working days" : r.hours === 1 ? "1 hour" : `${r.hours} hours` } } : {}) } as Intake & { offer?: Offer };
}

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** The answers as lines for the founder: in the mail, in the alert and on the page of the business. */
export function intakeLines(i: Intake | null | undefined): Array<[string, string]> {
  if (!i) return [];
  const rows: Array<[string, string | undefined | null | false]> = [
    ["Website", i.url], ["Kind of fault", i.problem && i.problem !== "other" ? getWebsiteRepair(i.problem)?.problem : null], ["What is broken", i.what], ["How to see it", i.steps], ["Since when", i.since], ["Error text", i.error],
    ["Built with", i.built && i.built !== "unknown" && BUILT[i.built]], ["Hosted at", i.host && i.host !== "unknown" && HOST[i.host]], ["The files are at", i.code && i.code !== "unknown" && CODE[i.code]], ["Who can change the domain", i.domain && i.domain !== "unknown" && DOMAIN[i.domain]],
    ["Needed by", i.needBy && day(i.needBy)], ["Who says OK", i.approver], ["Pictures and recordings", i.files?.length ? String(i.files.length) : null],
  ];
  return rows.filter((r): r is [string, string] => !!r[1]);
}
/** New answers replace old ones; what is not answered stays. */
export const mergeIntake = (old: Intake, more: Partial<SetupAnswers>): Intake => ({ ...old, ...(Object.fromEntries(Object.entries(more).filter(([k, v]) => v !== undefined && !(v === "unknown" && old[k as keyof Intake])))) });
