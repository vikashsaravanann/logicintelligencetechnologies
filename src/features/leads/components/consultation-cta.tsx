import { ArrowRight } from "lucide-react";
import Link from "next/link";

export default function ConsultationCTA() {
  return (
    <section className="relative overflow-hidden bg-white px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-6xl text-center">
        <div className="w-full overflow-hidden rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] px-6 py-12 sm:px-10 sm:py-16 md:px-16">
          <p className="inline-flex items-center justify-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Ready to Ship
          </p>
          <h2 className="mx-auto mt-3 mb-4 max-w-3xl text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#121826]">
            Build Your Platform, Website, or AI Agent
          </h2>

          <p className="mx-auto mb-8 max-w-2xl text-sm leading-relaxed text-[#52677C] sm:text-base">
            From full-stack SaaS platforms and Healthcare OS to autonomous WhatsApp, Instagram, Messenger, Discord, and Telegram chatbots — pay a starting plan online, or book a ₹49 consultation for a custom quote.
          </p>

          <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4">
            <Link
              href="/book-consultation"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#121826] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1E293B] sm:w-auto"
            >
              <span>Book Consultation — ₹49</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-semibold text-[#121826] transition hover:bg-slate-50 sm:w-auto"
            >
              View Pricing
            </Link>
          </div>
          <Link
            className="mt-5 inline-flex text-xs font-semibold text-[#1565C0] underline underline-offset-4 hover:text-[#0B2545]"
            href="/checklist"
          >
            Complete the Interactive Digital Project Checklist
          </Link>
        </div>
      </div>
    </section>
  );
}
