import Image from "next/image";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { COMPANY } from "@/config/company";

/** The page people reach from the confirmation link in the newsletter email. */
export function ConfirmationCard({ ok, title, text }: { ok: boolean; title: string; text: string }) {
  const Icon = ok ? CheckCircle2 : AlertCircle;
  return (
    <main className="flex min-h-screen flex-col justify-center bg-white px-4 py-12 text-[var(--lit-ink,#121826)] sm:px-6 sm:py-20">
      <section className="mx-auto w-full max-w-lg rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 shadow-sm sm:p-10">
        <div className="mb-6 flex items-center gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] pb-6">
          <Image src={COMPANY.logoIconPath} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] object-cover" />
          <p className="min-w-0 text-sm font-bold text-[var(--lit-navy,#0B2545)]">{COMPANY.nameOnOneLine}</p>
        </div>
        <Icon aria-hidden className={`h-10 w-10 ${ok ? "text-[var(--lit-teal-text,#0F766E)]" : "text-amber-600"}`} />
        <h1 className="mt-4 font-poppins text-2xl font-bold text-[var(--lit-navy,#0B2545)]">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">{text}</p>
        <Link
          href={ok ? "/blog" : "/"}
          className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--lit-navy,#0B2545)] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          {ok ? "Read our articles" : "Return to the homepage"}
          <ArrowRight aria-hidden className="h-4 w-4" />
        </Link>
      </section>
    </main>
  );
}
