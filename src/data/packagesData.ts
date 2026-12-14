/**
 * The 3 packages. Prices come from src/config/catalog.ts and specifications
 * from src/data/specSheets.ts, so every page, the AI assistant and the
 * structured data always show the same numbers.
 */
import { PACKAGE_PLANS, formatPaise } from "@/config/catalog";
import { STARTER_PAYMENT_TERMS, SPEC_SHEETS } from "@/data/specSheets";

const SUBTITLES: Record<string, string> = {
  "digital-launch-pack": "Everything you need to launch your business online, fast",
  "business-pro-pack": "Built to generate leads and take payments online",
  "enterprise-pack": "Custom software built around how your business works",
};

export const packagesData = PACKAGE_PLANS.map((plan) => {
  const sheet = SPEC_SHEETS[plan.slug];
  return {
    id: plan.slug,
    slug: plan.slug,
    title: plan.name,
    subtitle: SUBTITLES[plan.slug] ?? "",
    pricePaise: plan.startingPricePaise,
    price: `Starting from ${formatPaise(plan.startingPricePaise)}`,
    bestFor: sheet.bestFor,
    delivery: sheet.delivery,
    inclusions: sheet.inclusions,
    whatYouNeed: sheet.whatYouNeed,
    paymentTerms: STARTER_PAYMENT_TERMS,
    timeline: sheet.timeline,
  };
});

export function getPackageVisual(slug: string): string {
  return `/images/packages/${slug}.jpg`;
}
