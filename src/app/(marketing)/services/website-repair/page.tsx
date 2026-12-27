import Link from "next/link";
import { ArrowRight, Check, Eye, FileText, MessageCircle, Search, Wrench } from "lucide-react";
import BackToHome from "@/components/ui/back-to-home";
import CTASection from "@/components/ui/cta-section";
import JsonLd from "@/components/seo/json-ld";
import { QuickAnswer } from "@/components/seo/quick-answer";
import { ORG_ID, SITE, faqPage } from "@/lib/seo/schema";
import { pageMetadata } from "@/lib/seo/metadata";
import { COMPANY, whatsappChatUrl } from "@/config/company";
import { formatPaise, getServicePlan } from "@/config/catalog";
import { GST_PRICE_NOTE, GST_REGISTERED } from "@/config/tax";
import {
  CASINO_LINKS_PATH,
  REPAIR_FIRST_HOUR_PAISE,
  REPAIR_MIN_ORDER_ABROAD_USD,
  REPAIR_NEXT_HOUR_PAISE,
  REPAIR_PATH,
  REPAIR_PAY_AFTER_BELOW_PAISE,
  WEBSITE_REPAIRS,
  getWebsiteRepair,
  repairUsd,
} from "@/config/website-repair";
import { typicalTime } from "@/config/repair-details";
import { REPAIR_TERMS, SUPPORT_DAYS } from "@/config/website-intake";
import { REPLY_TIME } from "@/config/reply-times";
import { oneLineText } from "@/lib/brand-name";
import { RepairCheckForm } from "./RepairCheckForm";

export const metadata = pageMetadata({
  path: REPAIR_PATH,
  title: `Website Repair: Fixed Prices from ${formatPaise(REPAIR_FIRST_HOUR_PAISE)} | LIT`,
  description: `Broken button, security warning, slow page or a hacked website? Fixed repair prices from ${formatPaise(REPAIR_FIRST_HOUR_PAISE)}. Below ${formatPaise(REPAIR_PAY_AFTER_BELOW_PAISE)} you pay when the repair works.`,
  image: "/og/services.jpg",
});

const price = (slug: string) => formatPaise(getWebsiteRepair(slug)!.pricePaise);
const plan = (slug: string) => getServicePlan(slug)!;

const ANSWER = {
  q: "How much does a website repair cost?",
  a: `The first hour costs ${formatPaise(REPAIR_FIRST_HOUR_PAISE)} and every further hour ${formatPaise(REPAIR_NEXT_HOUR_PAISE)}. A wrong call button costs ${price("contact-link")}, a new security certificate ${price("security-warning")}, a faster page ${price("slow-page")} and the clean-up of a hacked website ${price("casino-links")}. You get the price in writing before we start, and below ${formatPaise(REPAIR_PAY_AFTER_BELOW_PAISE)} you pay when the repair works.`,
};

const STEPS = [
  { icon: MessageCircle, title: "Tell us what is wrong", body: "Fill in the short form below. We need no password and no access for this." },
  { icon: Eye, title: "We look at it", body: `You get a picture of the fault, the work, the time and the fixed price in writing ${REPLY_TIME.enquiry}.` },
  { icon: Wrench, title: "You invite us, we repair it", body: "After your yes you see the short steps for your hosting company. The time starts when we are in. We save a copy first." },
  { icon: Check, title: "You check it", body: `It works? Then you pay. From ${formatPaise(REPAIR_PAY_AFTER_BELOW_PAISE)}, half is paid before the start.` },
];

const FAQS = [
  { q: "Can you repair a website that you did not build?", a: "Yes. We repair WordPress websites, websites from a builder such as Wix or Shopify, and websites written in code. If a repair is not worth it, we say so." },
  { q: "Do you need my password?", a: "No, never. After your yes you invite us with your own dashboard, for example at Cloudflare, Vercel, Netlify, Hostinger, GoDaddy, cPanel, WordPress, Wix or Shopify. Your order page shows the exact steps, and also how you take the access back at the end." },
  { q: "I have only a folder or a ZIP file. Is that enough?", a: "Yes. You share the folder with us, and we compare it with your live website first, because such a folder is often older. This takes about one hour more. The price stays the same. Then we put the website online in the same way as before." },
  { q: "Somebody else looks after my website. What do I do?", a: "Give us the name and the phone number. We talk to this person and ask for an invitation. You do not have to explain anything technical." },
  { q: "How long does a repair take?", a: `Most small repairs take a few hours. The price list shows the planned time for each fault. The time starts when we have full access to your website, not when you pay.` },
  { q: "What happens if the repair takes longer than planned?", a: "You pay the price that we wrote. If the work itself is bigger than we saw at first, we stop, tell you why, and you decide about the new price." },
  { q: "What happens if you cannot repair it?", a: "Then you pay nothing for it. A part that you have paid already comes back to you in full." },
  { q: "What happens if the same fault comes back?", a: `${SUPPORT_DAYS} days of support are included. If the same fault comes back in this time, we repair it again without a new invoice.` },
  { q: "How do I pay?", a: "Online on your own order page at Logic Intelligence Technologies: UPI, card or net banking. The invoice and the receipt come by email." },
  { q: "Is GST added to the price?", a: GST_REGISTERED ? "Yes. 18% GST is added and shown before you pay." : "No. Logic Intelligence Technologies is not registered under GST yet, so the price you see is the price you pay." },
  { q: "What does a repair cost outside India?", a: `The same amount in dollars, but at least $${REPAIR_MIN_ORDER_ABROAD_USD} for one order, because payments from abroad have fees.` },
];
const CHOICES = WEBSITE_REPAIRS.map((r) => ({ slug: r.slug, problem: r.problem, price: formatPaise(r.pricePaise), usd: repairUsd(r.pricePaise), time: r.hours === null ? typicalTime("8 hours") : typicalTime(`${r.hours} hours`) }));

export default function WebsiteRepairPage() {
  const url = `${SITE}${REPAIR_PATH}`;
  return (
    <div className="min-h-screen overflow-x-hidden bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0]">
      <JsonLd
        data={[
          {
            "@type": "Service",
            "@id": `${url}#service`,
            name: "Website repair",
            serviceType: "Website repair",
            description: ANSWER.a,
            url,
            provider: { "@id": ORG_ID },
            areaServed: [{ "@type": "Country", name: "India" }, { "@type": "Place", name: "Worldwide" }],
            hasOfferCatalog: {
              "@type": "OfferCatalog",
              name: "Website repair, fixed prices",
              itemListElement: WEBSITE_REPAIRS.map((r) => ({
                "@type": "Offer",
                priceCurrency: "INR",
                price: (r.pricePaise / 100).toFixed(2),
                availability: "https://schema.org/InStock",
                seller: { "@id": ORG_ID },
                itemOffered: { "@type": "Service", name: r.problem, description: r.work },
              })),
            },
          },
          faqPage(url, [ANSWER, ...FAQS]),
        ]}
      />
      <BackToHome href="/services" label="All Services" />

      <section className="relative overflow-hidden border-b border-[#DFE7EF] bg-white px-5 pb-14 pt-36 sm:px-6 sm:pb-16 lg:px-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 text-center">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Fixed prices
          </span>
          <h1 className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-[#121826] sm:text-5xl">Website Repair</h1>
          <p className="mx-auto mb-4 max-w-2xl text-sm leading-relaxed text-[#52677C] sm:text-base">
            A button that calls nobody, a security warning, a page that does not open: most faults are repaired within hours. Here
            is what each repair costs. Below {formatPaise(REPAIR_PAY_AFTER_BELOW_PAISE)} you pay when it works.
          </p>
          <div className="flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
            <a href="#check" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#121826] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E293B]">
              <Search className="h-4 w-4 text-[#45D9D2]" aria-hidden />
              <span>Please look at my website</span>
            </a>
            <a
              href={whatsappChatUrl("Hello LIT, please look at my website: ")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#DFE7EF] bg-white px-6 py-3 text-sm font-semibold text-[var(--lit-navy,#0B2545)] shadow-2xs transition-colors hover:bg-[#F7F9FC]"
            >
              <MessageCircle className="h-4 w-4 text-[#1FA9A2]" aria-hidden />
              <span>Write on WhatsApp</span>
            </a>
            <a
              href={`mailto:${COMPANY.email}?subject=${encodeURIComponent("Website repair")}`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#DFE7EF] bg-white px-6 py-3 text-sm font-semibold text-[var(--lit-navy,#0B2545)] shadow-2xs transition-colors hover:bg-[#F7F9FC]"
            >
              <FileText className="h-4 w-4" aria-hidden />
              <span>Write an email</span>
            </a>
          </div>
        </div>
      </section>

      <QuickAnswer question={ANSWER.q} answer={ANSWER.a} className="py-10" />

      <section aria-labelledby="repair-prices" className="mx-auto max-w-5xl px-3 pb-14 sm:px-6 lg:px-8">
        <div className="mx-auto mb-8 max-w-2xl px-2 text-center">
          <h2 id="repair-prices" className="font-display text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-4xl">Price list</h2>
          <p className="mt-2 text-sm text-[var(--lit-text-muted,#52677C)]">
            The first hour costs {formatPaise(REPAIR_FIRST_HOUR_PAISE)}, every further hour {formatPaise(REPAIR_NEXT_HOUR_PAISE)}. Several
            repairs together are one order, so the first hour is charged once.
          </p>
        </div>
        <div className="overflow-hidden rounded-2xl border border-[#DFE7EF] bg-white shadow-sm">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Website repairs with working time and price in India and abroad</caption>
            <thead>
              <tr className="border-b border-[#DFE7EF] bg-[#EAF6FF] text-[11px] font-semibold text-[var(--lit-navy,#0B2545)] sm:text-xs">
                <th scope="col" className="px-3 py-3 sm:px-6">What is broken, and what we do</th>
                <th scope="col" className="hidden px-3 py-3 sm:table-cell">Time</th>
                <th scope="col" className="px-2 py-3 text-right sm:px-4">India</th>
                <th scope="col" className="px-3 py-3 text-right sm:px-6">Abroad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFE7EF]">
              {WEBSITE_REPAIRS.map((r) => (
                <tr key={r.slug} id={r.slug} className="scroll-mt-32 align-top">
                  <th scope="row" className="px-3 py-4 font-normal sm:px-6">
                    <span className="block text-sm font-semibold leading-snug text-[#121826]">{r.problem}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-[#52677C] sm:text-[13px]">
                      {r.work}
                      {r.slug === "casino-links" ? (
                        <>
                          .{" "}
                          <Link href={CASINO_LINKS_PATH} className="font-semibold text-[#1565C0] underline">
                            How to check it yourself
                          </Link>
                        </>
                      ) : null}
                    </span>
                  </th>
                  <td className="hidden whitespace-nowrap px-3 py-4 text-xs text-[#52677C] sm:table-cell sm:text-[13px]">
                    {r.hours === null ? "Set price" : r.hours === 1 ? "1 hour" : `${r.hours} hours`}
                  </td>
                  <td className="whitespace-nowrap px-2 py-4 text-right text-sm font-bold tabular-nums text-[var(--lit-navy,#0B2545)] sm:px-4 sm:text-base">
                    {formatPaise(r.pricePaise)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-right text-xs tabular-nums text-[#52677C] sm:px-6 sm:text-sm">{repairUsd(r.pricePaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 px-2 text-center text-xs text-[#52677C]">
          {GST_PRICE_NOTE}. Outside India, one order costs at least ${REPAIR_MIN_ORDER_ABROAD_USD}.
        </p>
      </section>

      <section aria-labelledby="repair-steps" className="border-y border-[#DFE7EF] bg-[#F7F9FC] px-5 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 id="repair-steps" className="mb-8 text-center font-display text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-3xl">How it works</h2>
          <ol className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <li key={title} className="flex flex-col items-center rounded-2xl border border-[#DFE7EF] bg-white p-6 text-center">
                <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#BFE3FA] bg-[#EAF6FF]">
                  <Icon className="h-5 w-5 text-[#1565C0]" aria-hidden />
                </span>
                <h3 className="text-sm font-bold text-[#121826]">
                  {i + 1}. {title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52677C] sm:text-[13px]">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="check" aria-labelledby="repair-check" className="mx-auto max-w-4xl scroll-mt-24 px-3 py-14 sm:px-6">
        <div className="mx-auto mb-8 max-w-2xl px-2 text-center">
          <h2 id="repair-check" className="font-display text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-4xl">Please look at my website</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">The more you tell us, the faster you get the exact price. Only four fields are required.</p>
        </div>
        <RepairCheckForm choices={CHOICES} />
      </section>

      <section aria-labelledby="repair-rules" className="border-y border-[#DFE7EF] bg-[#F7F9FC] px-5 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 id="repair-rules" className="mb-8 text-center font-display text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-3xl">Our rules for every repair</h2>
          <ul className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {REPAIR_TERMS.map((t) => (
              <li key={t.title} className="flex flex-col items-center rounded-2xl border border-[#DFE7EF] bg-white p-6 text-center">
                <h3 className="text-sm font-bold text-[#121826]">{t.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52677C] sm:text-[13px]">{t.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="repair-more" className="mx-auto max-w-6xl px-5 py-14 sm:px-6 lg:px-8">
        <h2 id="repair-more" className="mb-8 text-center font-display text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-3xl">When a repair is not enough</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { href: "/services/business-website", title: "Not made for phones", body: `If the whole page is only made for computers, a new website is cheaper than many repairs. ${plan("business-website").name} from ${formatPaise(plan("business-website").startingPricePaise)}.` },
            { href: "/maintenance/plans", title: "Nobody looks after it", body: `Updates, checks and backups every month: ${plan("business-website").name} care from ${formatPaise(plan("business-website").maintenance.essential)} a month.` },
            { href: "/services/seo-optimization", title: "Nobody finds it", body: `The website works, but Google and AI assistants do not show it. ${plan("seo-optimization").name} from ${formatPaise(plan("seo-optimization").startingPricePaise)} a month.` },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="group flex flex-col rounded-2xl border border-[#DFE7EF] bg-white p-6 text-center shadow-xs transition-all hover:border-[#1FA9A2]/40 hover:shadow-md">
              <h3 className="text-base font-bold text-[#121826]">{c.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#52677C]">{c.body}</p>
              <span className="mt-4 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#1565C0]">
                See the details <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
        <Link href={CASINO_LINKS_PATH} className="group mt-4 flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#BFE3FA] bg-[#EAF6FF] p-6 text-center transition-colors hover:border-[#1565C0]/40 sm:flex-row sm:gap-3">
          <Search className="h-5 w-5 shrink-0 text-[#1565C0]" aria-hidden />
          <span className="text-sm font-semibold text-[#0B2545] sm:text-base">Is your website linking to casinos? Check it in two minutes.</span>
          <ArrowRight className="hidden h-4 w-4 text-[#1565C0] transition-transform group-hover:translate-x-0.5 sm:block" aria-hidden />
        </Link>
      </section>

      <section aria-labelledby="repair-faq" className="mx-auto max-w-3xl px-5 pb-14 sm:px-6">
        <h2 id="repair-faq" className="mb-6 text-center font-display text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-3xl">Questions</h2>
        <div className="divide-y divide-[#DFE7EF] rounded-2xl border border-[#DFE7EF] bg-white">
          {FAQS.map((f) => (
            <div key={f.q} className="px-5 py-5 sm:px-7">
              <h3 className="text-sm font-bold text-[#121826] sm:text-base">{oneLineText(f.q)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#52677C]">{oneLineText(f.a)}</p>
            </div>
          ))}
        </div>
      </section>

      <CTASection
        title="Something Is Broken?"
        subtitle="Tell us the address of your website. You get a picture of the fault and the exact price in writing."
        primaryCta={{ label: "Please look at my website", href: "/services/website-repair#check" }}
      />
    </div>
  );
}
