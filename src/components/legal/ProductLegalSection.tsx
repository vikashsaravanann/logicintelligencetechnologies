import Link from "next/link";

type Item = { product: "Groundline" | "Logic Voice" | "Logic Super Intelligence"; href: string; text: React.ReactNode };

/** Product-specific terms for Groundline, Logic Voice and Logic Super Intelligence inside a company legal page. */
export function ProductLegalSection({ title, intro, items }: { title: string; intro?: string; items: Item[] }) {
  return (
    <section id="products" className="scroll-mt-24 rounded-3xl border border-[#DFE7EF] bg-white p-5 sm:p-8">
      <h2 className="text-lg font-bold text-[#121826]">{title}</h2>
      {intro && <p className="mt-2 text-sm leading-relaxed text-[#52677C]">{intro}</p>}
      <div className="mt-5 grid gap-3">
        {items.map((it) => (
          <div key={it.product} className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-4 text-sm leading-relaxed sm:p-5">
            <Link href={it.href} className="mb-1 block text-sm font-bold text-[#121826] hover:text-[#1565C0]">
              {it.product}
            </Link>
            <div className="text-[#334155]">{it.text}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
