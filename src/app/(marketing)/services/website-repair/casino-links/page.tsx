import Link from "next/link";
import { ArrowRight, BellRing, Copy, DoorClosed, Eraser, KeyRound, MessageCircle, RefreshCw, SearchCheck, TrendingDown, UserX } from "lucide-react";
import BackToHome from "@/components/ui/back-to-home";
import JsonLd from "@/components/seo/json-ld";
import { QuickAnswer } from "@/components/seo/quick-answer";
import { CasinoLinkChecker } from "@/components/repair/casino-link-checker";
import { ORG_ID, SITE, faqPage } from "@/lib/seo/schema";
import { pageMetadata } from "@/lib/seo/metadata";
import { whatsappChatUrl } from "@/config/company";
import { formatPaise } from "@/config/catalog";
import { CASINO_LINKS_PATH, CASINO_LINK_STUDY, REPAIR_PATH, getWebsiteRepair } from "@/config/website-repair";
import { oneLineText } from "@/lib/brand-name";

const CLEANUP = getWebsiteRepair("casino-links")!;
const n = (x: number) => x.toLocaleString("en-IN");
const PUBLISHED = "2026-12-27";

export const metadata = pageMetadata({
  path: CASINO_LINKS_PATH,
  title: "Is Your Website Linking to Casinos? Check It | LIT",
  description: `We opened ${n(CASINO_LINK_STUDY.websites)} business websites. ${n(CASINO_LINK_STUDY.withLinks)} linked to casinos in their code. Check yours in two minutes, and see what to do.`,
  image: "/og/services.jpg",
});

const ANSWER = {
  q: "How do I find hidden casino links on my website?",
  a: "Open your website on a computer, press Ctrl and U to see the page code, and search it for casino, bet, slot and poker. Links that you did not place mean that somebody else can change your website. Change all passwords, update the system, remove the links, and ask Google for a new check.",
};

const CHECK = [
  "Open your website on a computer.",
  "Press Ctrl and U (on a Mac: Option, Command and U). The code of the page opens.",
  "Select everything with Ctrl and A, copy it with Ctrl and C, and paste it below.",
  "Search Google for: site:yourwebsite.com casino. Use your own address. Pages that you never made can show up here.",
];

const MEANING = [
  { icon: UserX, title: "Somebody else can change your page", body: "The links did not come by themselves. Usually an old plugin or a weak password left a door open.", source: { label: "Google on hacked content", href: "https://developers.google.com/search/docs/essentials/spam-policies#hacked-content" } },
  { icon: TrendingDown, title: "Google may show you lower", body: "Google writes that websites which break its spam rules may rank lower or not appear at all.", source: { label: "Google spam policies", href: "https://developers.google.com/search/docs/essentials/spam-policies" } },
  { icon: BellRing, title: "Visitors may see a warning", body: "Affected pages can appear with a warning label in the results, or with a warning page in the browser.", source: { label: "Search Console help", href: "https://support.google.com/webmasters/answer/9044101" } },
];

const TODO = [
  { icon: KeyRound, title: "Change every password", body: "Website, hosting, database and email. Delete users that you do not know." },
  { icon: Copy, title: "Save a copy", body: "Files and database as they are now. Mark the copy as infected and never put it back online." },
  { icon: DoorClosed, title: "Close the door", body: "Update the system, the theme and all plugins. Remove everything that you do not use." },
  { icon: Eraser, title: "Remove the links", body: "Look in the theme, in the database and in the footer. Look for pages that you never made, too." },
  { icon: SearchCheck, title: "Ask Google to look again", body: "In Search Console, open Security issues and request a review. It can take from a few days to a few weeks." },
  { icon: RefreshCw, title: "Look again after a week", body: "If the links are back, the door is still open." },
];

const FAQS = [
  { q: "Did I do something wrong?", a: "Usually not. The common reasons are software that nobody updated and passwords that are short or used twice. The owner of the website often notices nothing for months." },
  { q: "Can I just delete the links?", a: "You can, but they often come back while the door is open. Change the passwords and update the system first, then remove the links." },
  { q: "Are my visitors in danger?", a: "Most of these links only use your good name to push other websites on Google. Some hacked websites also send visitors to foreign pages. So do not wait." },
  { q: "What does the clean-up cost?", a: `${formatPaise(CLEANUP.pricePaise)}, a fixed price. It includes the removal of all foreign links, updates, new passwords and a new check by Google. Half is paid before the start, half when the website is clean.` },
];

const SOURCES = [
  { label: "Google Search Central: spam policies", href: "https://developers.google.com/search/docs/essentials/spam-policies" },
  { label: "Search Console help: security issues report", href: "https://support.google.com/webmasters/answer/9044101" },
  { label: "web.dev: clean and maintain your site", href: "https://web.dev/articles/clean-and-maintain-your-site" },
];

export default function CasinoLinksPage() {
  const url = `${SITE}${CASINO_LINKS_PATH}`;
  return (
    <div className="min-h-screen overflow-x-hidden bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0]">
      <JsonLd
        data={[
          {
            "@type": "Article",
            "@id": `${url}#article`,
            headline: "Is your website linking to casinos?",
            description: ANSWER.a,
            datePublished: PUBLISHED,
            dateModified: PUBLISHED,
            inLanguage: "en",
            mainEntityOfPage: url,
            author: { "@id": ORG_ID },
            publisher: { "@id": ORG_ID },
          },
          faqPage(url, [ANSWER, ...FAQS]),
        ]}
      />
      <BackToHome href={REPAIR_PATH} label="Website Repair" />

      <section className="relative overflow-hidden border-b border-[#DFE7EF] bg-white px-5 pb-14 pt-36 sm:px-6 sm:pb-16 lg:px-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 text-center">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Two-minute check
          </span>
          <h1 className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-[#121826] sm:text-5xl">Is Your Website Linking to Casinos?</h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#52677C] sm:text-base">
            In {CASINO_LINK_STUDY.month} we opened the home pages of {n(CASINO_LINK_STUDY.websites)} businesses in {CASINO_LINK_STUDY.countries} countries.{" "}
            <strong className="text-[#121826]">{n(CASINO_LINK_STUDY.withLinks)} of them linked to casino or betting pages.</strong> Hospitals, schools and hotels
            were among them. Visitors rarely see these links. Search engines do.
          </p>
        </div>
      </section>

      <QuickAnswer question={ANSWER.q} answer={ANSWER.a} className="py-10" />

      <section aria-labelledby="casino-check" className="mx-auto max-w-3xl px-5 pb-14 sm:px-6">
        <h2 id="casino-check" className="mb-6 text-center font-display text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-3xl">Check your website</h2>
        <ol className="mb-6 grid gap-3 sm:grid-cols-2">
          {CHECK.map((step, i) => (
            <li key={step} className="flex items-start gap-3 rounded-2xl border border-[#DFE7EF] bg-white p-4 text-sm leading-relaxed text-[#334155]">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#BFE3FA] bg-[#EAF6FF] text-xs font-bold text-[#0B2545]">{i + 1}</span>
              <span className="min-w-0 break-words">{step}</span>
            </li>
          ))}
        </ol>
        <CasinoLinkChecker />
      </section>

      <section aria-labelledby="casino-meaning" className="border-y border-[#DFE7EF] bg-[#F7F9FC] px-5 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 id="casino-meaning" className="mb-8 text-center font-display text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-3xl">What such links mean</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {MEANING.map(({ icon: Icon, title, body, source }) => (
              <div key={title} className="flex flex-col items-center rounded-2xl border border-[#DFE7EF] bg-white p-6 text-center">
                <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#BFE3FA] bg-[#EAF6FF]">
                  <Icon className="h-5 w-5 text-[#1565C0]" aria-hidden />
                </span>
                <h3 className="text-base font-bold text-[#121826]">{title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#52677C]">{body}</p>
                <a href={source.href} target="_blank" rel="noopener noreferrer" className="mt-3 text-xs font-semibold text-[#1565C0] underline">
                  {source.label}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="casino-todo" className="mx-auto max-w-6xl px-5 py-14 sm:px-6 lg:px-8">
        <h2 id="casino-todo" className="mb-8 text-center font-display text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-3xl">What to do now</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TODO.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="flex items-start gap-4 rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#BFE3FA] bg-[#EAF6FF]">
                <Icon className="h-5 w-5 text-[#1565C0]" aria-hidden />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#121826] sm:text-base">
                  {i + 1}. {title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#52677C]">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="casino-help" className="px-5 pb-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl rounded-3xl border border-[#BFE3FA] bg-[#EAF6FF] p-7 text-center sm:p-10">
          <h2 id="casino-help" className="font-display text-2xl font-bold text-[#0B2545] sm:text-3xl">We can do it for you</h2>
          <p className="mt-3 font-display text-4xl font-extrabold tabular-nums text-[#121826] sm:text-5xl">{formatPaise(CLEANUP.pricePaise)}</p>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#334155] sm:text-base">
            One fixed price: foreign links out, updates, new passwords, and a new check by Google. Half before the start, half when your website is clean.
          </p>
          <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <a
              href={whatsappChatUrl("Hello LIT, I found foreign links on my website. The address is: ")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#121826] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1E293B]"
            >
              <MessageCircle className="h-4 w-4 text-[#45D9D2]" aria-hidden />
              Write to us on WhatsApp
            </a>
            <Link href={REPAIR_PATH} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#9CCBEB] bg-white px-6 py-3 text-sm font-semibold text-[#0B2545] transition-colors hover:bg-[#F7F9FC]">
              All repair prices <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="casino-faq" className="mx-auto max-w-3xl px-5 pb-10 sm:px-6">
        <h2 id="casino-faq" className="mb-6 text-center font-display text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-3xl">Questions</h2>
        <div className="divide-y divide-[#DFE7EF] rounded-2xl border border-[#DFE7EF] bg-white">
          {FAQS.map((f) => (
            <div key={f.q} className="px-5 py-5 sm:px-7">
              <h3 className="text-sm font-bold text-[#121826] sm:text-base">{oneLineText(f.q)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#52677C]">{oneLineText(f.a)}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="How we counted, and sources" className="mx-auto max-w-3xl px-5 pb-20 text-center text-xs leading-relaxed text-[#52677C] sm:px-6">
        <p>
          How we counted: public home pages of businesses that name a website on OpenStreetMap, opened in {CASINO_LINK_STUDY.month}. We looked for links to casino and betting pages in
          the page code, checked every hit by hand and left out the harmless ones, for example links to help for gamblers. Websites that had turned into a betting page as a whole are not counted. We name no business here.
        </p>
        <p className="mt-3">
          Sources:{" "}
          {SOURCES.map((s, i) => (
            <span key={s.href}>
              {i ? " · " : ""}
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1565C0] underline">
                {s.label}
              </a>
            </span>
          ))}
        </p>
      </section>
    </div>
  );
}
