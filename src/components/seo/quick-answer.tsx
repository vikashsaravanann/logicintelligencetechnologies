import { oneLineText } from "@/lib/brand-name";

/**
 * A short, self-contained answer near the top of a page. Search engines and AI
 * answer engines quote passages like this directly, so it states plain facts in
 * 40–60 words with no marketing language.
 */
export function QuickAnswer({ question, answer, className = "" }: { question: string; answer: string; className?: string }) {
  return (
    <section aria-label={question} className={`mx-auto max-w-3xl px-4 sm:px-6 ${className}`}>
      <div className="rounded-2xl border border-[#DFE7EF] bg-[#F7F9FC] px-5 py-5 sm:px-7 sm:py-6 text-center">
        <p className="mb-2 text-[11px] font-mono font-semibold uppercase tracking-widest text-[#1565C0]">In short</p>
        <h2 className="mb-2 text-[15px] sm:text-lg font-bold text-[var(--lit-ink,#121826)]">{oneLineText(question)}</h2>
        <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--lit-text-muted,#4B5563)]">{oneLineText(answer)}</p>
      </div>
    </section>
  );
}

export default QuickAnswer;
