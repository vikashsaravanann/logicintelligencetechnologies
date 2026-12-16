import { pageMetadata } from "@/lib/seo/metadata";
import JsonLd from "@/components/seo/json-ld";
import { organizationNode, serviceOfferCatalog } from "@/lib/seo/schema";
import { SERVICE_STARTER_PLANS, SERVICE_COUNT, formatPaise } from "@/config/catalog";

const LOWEST = Math.min(...SERVICE_STARTER_PLANS.map((p) => p.startingPricePaise));

export const metadata = pageMetadata({
  path: "/pricing",
  title: `Pricing: ${SERVICE_COUNT} Services from ${formatPaise(LOWEST)} | Logic Intelligence Technologies`,
  description: `Starting prices for all ${SERVICE_COUNT} services, AI chatbots, AI agents, voice agents, Health Care and maintenance plans, in INR with a USD view. Pay online via Logic Intelligence Technologies.`,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={[serviceOfferCatalog(), organizationNode()]} />
      {children}
    </>
  );
}
