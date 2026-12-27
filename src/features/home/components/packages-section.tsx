"use client";

import { Check, ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { packagesData } from "@/data/packagesData";
import { CurrencyToggle, Price } from "@/components/pricing/currency";
import { oneLineText } from "@/lib/brand-name";

export default function PackagesSection() {
  return (
    <section
      id="packages"
      className="py-20 md:py-28 bg-white relative border-b border-[#DFE7EF]"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Turnkey Engineering Packages
          </span>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#121826] tracking-tight leading-[1.08]">
            Transparent Investments. Deterministic Value.
          </h2>

          <p className="text-[#475569] text-sm sm:text-base leading-relaxed">
            Fixed scope, clear milestones, published starting prices and no hidden costs.
          </p>
          <CurrencyToggle className="pt-2" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {packagesData.map((pkg) => {
            const isPopular = pkg.slug === "business-pro-pack";
            return (
              <div
                key={pkg.slug}
                className={`relative rounded-3xl p-7 sm:p-8 flex flex-col justify-between h-full transition-all duration-300 hover:-translate-y-1 ${
                  isPopular
                    ? "bg-[#F8FAFC] border-2 border-[#121826] shadow-md"
                    : "bg-white border border-[#DFE7EF] hover:border-[#1565C0]/40 shadow-2xs"
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-4 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-white bg-[#121826] shadow-xs">
                    Featured Tier
                  </div>
                )}

                <div>
                  <div className="mb-6">
                    <h3 className="text-xl sm:text-2xl font-display font-bold text-[#121826] mb-2">
                      {pkg.title}
                    </h3>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#52677C] mb-3 font-semibold">
                      Starting investment
                    </p>
                    <div className="mb-5">
                      <span className="text-3xl sm:text-4xl font-display font-bold text-[#121826]">
                        <span className="text-base font-semibold text-slate-500 mr-1">from</span>
                        <Price paise={pkg.pricePaise} />
                      </span>
                    </div>
                    <div className="text-xs font-medium text-[#475569] bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0]">
                      <span className="text-[#1565C0] font-mono uppercase tracking-wider font-bold block mb-1 text-[10px]">
                        Target Organization
                      </span>
                      {pkg.bestFor}
                    </div>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {pkg.inclusions.slice(0, 6).map((f) => (
                      <li
                        key={f.title}
                        className="flex gap-3 items-start text-xs sm:text-sm text-[#121826] leading-relaxed"
                      >
                        <Check className="h-4 w-4 shrink-0 text-[#1565C0] mt-0.5" aria-hidden="true" />
                        <span>{oneLineText(f.title)}</span>
                      </li>
                    ))}
                    {pkg.inclusions.length > 6 && (
                      <li className="text-xs font-mono text-[#1565C0] font-semibold pl-7">
                        + {pkg.inclusions.length - 6} additional architecture deliverables
                      </li>
                    )}
                  </ul>
                </div>

                <div className="pt-4 border-t border-[#DFE7EF] space-y-2.5">
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className={`flex items-center justify-center w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-200 ${
                      isPopular
                        ? "bg-[#121826] text-white hover:bg-[#1E293B] shadow-xs"
                        : "bg-white border border-[#CBD5E1] text-[#121826] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <span>View Package Specifications</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-2" />
                  </Link>

                  <Link
                    href="/book-consultation"
                    className="flex min-h-[38px] items-center justify-center text-xs font-mono tracking-wider uppercase text-[#52677C] hover:text-[#1565C0] font-semibold transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 mr-1.5 text-[#1565C0]" />
                    <span>Book Consultation — ₹49</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
