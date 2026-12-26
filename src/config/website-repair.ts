/**
 * WEBSITE REPAIR — fixed prices for small repairs (single source of truth).
 *
 * The first hour costs ₹999, every further hour ₹500. The repair page, the
 * quotation catalogue, the AI knowledge and /llms files all read this file, and
 * the outreach guide uses the same numbers. Integer paise only.
 */
import { getServicePlan } from "./catalog";
import { formatUsd, paiseToUsd } from "./currency";

export const REPAIR_FIRST_HOUR_PAISE = 99_900;
export const REPAIR_NEXT_HOUR_PAISE = 50_000;
/** Below this amount the client pays when the repair works. From here on: half before, half after. */
export const REPAIR_PAY_AFTER_BELOW_PAISE = 500_000;
/** Smallest order for clients outside India, because payments from abroad have fees. */
export const REPAIR_MIN_ORDER_ABROAD_USD = 25;

export interface WebsiteRepair {
  slug: string;
  /** What the owner sees. */
  problem: string;
  /** What we do about it. */
  work: string;
  /** Planned hours. `null`: the price of a published service applies. */
  hours: number | null;
  pricePaise: number;
}

/** Price of a repair that takes `hours` full hours. Throws on anything that is not a whole number from 1 to 40. */
export function repairPricePaise(hours: number): number {
  if (!Number.isInteger(hours) || hours < 1 || hours > 40) throw new RangeError(`repair hours must be a whole number from 1 to 40, got ${hours}`);
  return REPAIR_FIRST_HOUR_PAISE + REPAIR_NEXT_HOUR_PAISE * (hours - 1);
}

const repair = (slug: string, problem: string, work: string, hours: number): WebsiteRepair => ({ slug, problem, work, hours, pricePaise: repairPricePaise(hours) });

export const WEBSITE_REPAIRS: ReadonlyArray<WebsiteRepair> = [
  repair("contact-link", "The call, email or WhatsApp button does not reach you", "The correct link on every page, tested before and after", 1),
  repair("email-address", "The email address on the website cannot receive mail", "A working address on every page, tested with a real message", 1),
  repair("shared-links", "A shared link opens an error page", "Every page opens directly, tested on a phone and a computer", 1),
  repair("sample-text", "Sample text, or a wrong title on Google", "All sample texts replaced, title and description written", 2),
  repair("broken-links", "Broken links or missing pictures", "All of them repaired, the whole menu checked", 2),
  repair("contact-form", "The contact form sends nothing to you", "The form reaches your mailbox, with protection against spam", 3),
  repair("security-warning", "The browser shows a security warning", "A new certificate that renews itself, every visitor led to the secure address", 3),
  repair("not-on-google", "The website tells Google not to list it", "The line removed, Search Console and site map set up", 3),
  repair("phone-layout", "The page is wider than the phone", "The page fits every phone, tested on five sizes", 4),
  repair("slow-page", "The page loads slowly", "Pictures and videos made small, measured before and after", 5),
  repair("old-wordpress", "A very old WordPress", "Full copy, update, and a test of every page", 7),
  {
    slug: "website-down",
    problem: "The website does not open",
    work: "Cause found, website back online, hosting and certificate set up",
    hours: null,
    // Same published price as the service "Web Deployment & Hosting Setup".
    pricePaise: getServicePlan("web-deployment")!.startingPricePaise,
  },
  repair("casino-links", "Hidden links to casinos or other foreign websites", "Clean-up, updates, new passwords, and a new check by Google", 13),
];

export function getWebsiteRepair(slug: string): WebsiteRepair | undefined {
  return WEBSITE_REPAIRS.find((r) => r.slug === slug);
}

export function repairPaidAfter(pricePaise: number): boolean {
  return pricePaise < REPAIR_PAY_AFTER_BELOW_PAISE;
}

/** Price abroad: the same amount in dollars, but never below the smallest order. */
export function repairUsd(pricePaise: number): string {
  return paiseToUsd(pricePaise) < REPAIR_MIN_ORDER_ABROAD_USD ? `$${REPAIR_MIN_ORDER_ABROAD_USD}` : formatUsd(pricePaise);
}

export const REPAIR_PATH = "/services/website-repair";
export const CASINO_LINKS_PATH = `${REPAIR_PATH}/casino-links`;

/** Our own count: home pages that opened in December 2026, and how many linked to casino or betting pages. Every hit was checked by hand. */
export const CASINO_LINK_STUDY = { websites: 17_458, withLinks: 110, countries: 10, month: "December 2026" } as const;
