/** What the pages of a project decide without a browser and without a server: pure, so that the tests can read it. */
import { formatPaise, getStarterPlan } from "@/config/catalog";
import type { ProjectKind } from "@/lib/projects/answers";
import { stateOf, todayOf, type StepKey, type StepSlug, type StepState } from "@/lib/projects/steps";
import type { ProjectSummary, ProjectView } from "@/lib/projects/view";

/** What one step shows: its form, the plan before the start, our progress, "We are working on it", or the finished step to read. */
export type Screen = "form" | "plan" | "progress" | "waiting" | "done" | "locked" | "not_needed" | "private";

type Seen = Pick<ProjectView, "viewer" | "steps" | "quotation" | "agreement" | "payments" | "onboarding" | "plan" | "delivery">;
const MONEY: ReadonlySet<string> = new Set(["quotation", "agreement", "advance-payment", "final-payment"]);

export function screenOf(view: Seen, slug: StepSlug): Screen {
  const state = view.steps.find((s) => s.slug === slug)?.state ?? "locked";
  if (state === "locked") return "locked";
  if (state === "not_needed") return "not_needed";
  if (view.viewer === "staff" && MONEY.has(slug)) return "private";
  if (state === "done") return "done";
  if (slug === "development") return "progress";
  if (state === "waiting") return "waiting";
  // The step is open, but what it needs is still on its way.
  if (slug === "quotation" && !view.quotation) return "waiting";
  if (slug === "agreement" && !view.agreement) return "waiting";
  if (slug === "advance-payment" && !view.payments.first) return "waiting";
  if (slug === "final-payment" && !view.payments.second) return "waiting";
  if (slug === "delivery" && !view.delivery) return "waiting";
  if (slug === "onboarding" && view.onboarding && state !== "change") return view.plan.length ? "plan" : "waiting";
  return "form";
}

/** On these screens something can happen without the client: the page looks for news. */
export const looksForNews = (screen: Screen, slug: StepSlug): boolean =>
  screen === "waiting" || screen === "progress" || (screen === "form" && (slug === "advance-payment" || slug === "final-payment"));

export interface StageRow { stage_key: string; status: string; updated_at: string | null }
/** The answer to one look at the steps: nothing new, read this page again, or go to another step. */
export function newsFrom(rows: ReadonlyArray<StageRow>, steps: ReadonlyArray<{ key: StepKey; slug: StepSlug; status: string }>, here: StepSlug, before: string | null): { mark: string; act: "none" | "again" | StepSlug } {
  const now = steps.map((s) => ({ ...s, row: rows.find((r) => r.stage_key === s.key) }));
  const mark = now.map((s) => `${s.key}:${s.row?.status ?? ""}:${s.row?.updated_at ?? ""}`).join("|");
  // Without rows the look has failed, for example because the sign-in has ended. That is no news.
  if (!rows.length || now.some((s) => !s.row)) return { mark: before ?? "", act: "none" };
  const today = todayOf(now.map((s) => ({ slug: s.slug, state: stateOf(s.row!.status, s.key) })));
  const changed = now.some((s) => s.row!.status !== s.status) || (Boolean(before) && before !== mark);
  return { mark, act: !changed ? "none" : today.slug === here ? "again" : today.slug };
}

const WORDS: Record<StepState, string> = { done: "Done", open: "Your turn", change: "Your turn", waiting: "We are working on it", locked: "Later", not_needed: "Not needed" };
export const stateWord = (state: StepState): string => WORDS[state];

export const rupees = (paise: number): string => formatPaise(paise);
export const payLabel = (paise: number): string => `Pay ${rupees(paise)} securely`;

export function dayText(iso: string | null | undefined): string {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(d) : "";
}

/** The three questions of the form are one text for the server and for the quotation. Both ways, so that a finished form can be filled in again. */
const PARTS = [["need", "What I need"], ["business", "My business"], ["customers", "My customers"]] as const;
export type What = Record<(typeof PARTS)[number][0], string>;
export const joinWhat = (w: What): string => PARTS.filter(([k]) => w[k].trim()).map(([k, name]) => `${name}: ${w[k].trim()}`).join("\n\n");
export function splitWhat(text: string): What {
  const out: What = { need: "", business: "", customers: "" };
  const found = [...text.matchAll(/^(What I need|My business|My customers): /gm)];
  if (!found.length || found[0].index !== 0) return { ...out, need: text.trim() };
  found.forEach((m, i) => {
    const key = PARTS.find(([, name]) => name === m[1])![0];
    out[key] = text.slice(m.index + m[0].length, found[i + 1]?.index).trim();
  });
  return out;
}

/** What stands in the price list for one service. */
export const includedIn = (service: string | undefined): readonly string[] => (service ? getStarterPlan(service)?.baselineScope ?? [] : []);
/** What clients of each kind often want. Left: the point as it stands in the price list. Right: the same in simple words. */
export const POINTS: Readonly<Record<ProjectKind, Readonly<Record<string, string>>>> = {
  website: { "Contact form and WhatsApp": "Contact form and WhatsApp", "SEO basics": "Found on Google", "Room gallery": "Gallery with pictures", "Booking enquiry form": "Booking enquiry", "Trip cost calculator": "Price calculator", "Package listing": "List of your offers", "Integrated online payments": "Online payment", "Blog and SEO setup": "News or blog", "Up to 10 pages + admin panel": "Change the texts myself", "Booking or quotation system": "Booking system" },
  shop: { "Cart and online checkout": "Cart and online payment", "Order management": "List of all orders", "GST invoices": "Invoices with GST" },
  webapp: { "User login and roles": "Sign-in for different people", "Subscription billing": "Monthly payments of your customers", "Admin console": "Admin area", "Database and REST APIs": "Connection to other programs" },
  mobile: { "API backend": "Sign-in and saved data", "Play Store submission": "In the Play Store", "Score and progress saving": "Saved score and progress" },
  software: { "Role-based login": "Sign-in for different people", "Reports and exports": "Reports and Excel files", "Follow-up reminders": "Reminders", "Leads and sales pipeline": "List of enquiries and sales", "GST invoices": "Invoices with GST", "Payment tracking": "Who has paid, who has not", "Answers from your approved content (RAG)": "Answers from your own documents", "Human handoff": "A person can take over the chat" },
};
export const pointsOf = (kind: ProjectKind, service?: string): string[] => Object.entries(POINTS[kind]).filter(([p]) => !includedIn(service).includes(p)).map(([, words]) => words);

/** The form keeps the pages, the ticks and the own words apart. For the server they are one list. */
const PAGES = "Pages: ";
export const joinPoints = (pages: string, ticked: readonly string[], own: string): string[] =>
  [...(pages.trim() ? [`${PAGES}${pages.trim()}`] : []), ...ticked, ...own.split("\n").map((l) => l.trim()).filter(Boolean)];
export function splitPoints(points: readonly string[], known: ReadonlySet<string>): { pages: string; ticked: string[]; own: string } {
  const pages = points.find((p) => p.startsWith(PAGES));
  const rest = points.filter((p) => p !== pages);
  return { pages: pages?.slice(PAGES.length) ?? "", ticked: rest.filter((p) => known.has(p)), own: rest.filter((p) => !known.has(p)).join("\n") };
}

type Summary = Pick<ProjectSummary, "status" | "today">;
/** The one button to a project: it says what comes when he presses it. */
export function todayButton(p: Summary): string {
  if (p.status === "completed") return "Look at your project";
  const { number, title, state } = p.today;
  return state === "open" || state === "change" ? `Go on with step ${number}: ${title}` : `See step ${number}: ${title}`;
}
export function todayPill(p: Summary): { word: string; tone: "green" | "blue" | "amber" | "neutral" } {
  if (p.status === "completed") return { word: "Finished", tone: "green" };
  if (p.status === "paused" || p.status === "cancelled") return { word: p.status === "paused" ? "Paused" : "Ended", tone: "neutral" };
  return p.today.state === "open" || p.today.state === "change" ? { word: "Your turn", tone: "blue" } : { word: "We are working on it", tone: "amber" };
}
