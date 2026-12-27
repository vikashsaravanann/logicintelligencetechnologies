"use client";

import { motion } from "framer-motion";
import { Star, ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { testimonials } from "@/data/testimonialsData";

export default function TestimonialsSection() {
  const hasTestimonials = testimonials.length > 0;

  return (
    <section
      id="testimonials"
      className="py-20 md:py-28 bg-[#F8FAFC] border-b border-[#DFE7EF] relative overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-14 max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Client Verification &amp; Engagement
          </span>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#121826] tracking-tight leading-[1.08]">
            Client Perspectives &amp; Verification
          </h2>

          {hasTestimonials && (
            <p className="text-[#475569] max-w-2xl mx-auto text-sm sm:text-base">
              Verified feedback from organizations powered by Logic&nbsp;Intelligence&nbsp;Technologies architectures.
            </p>
          )}
        </div>

        {hasTestimonials ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t, i) => (
              <motion.figure
                key={t.id}
                initial={{ opacity: 1, y: 0 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: i * 0.08 }}
                className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-7 flex flex-col justify-between shadow-2xs transition-all hover:shadow-md hover:border-[#1565C0]/40"
              >
                <div>
                  {t.rating && (
                    <div className="flex gap-1 mb-4">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-4 h-4 ${
                            idx < t.rating! ? "fill-amber-400 text-amber-400" : "text-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                  <blockquote className="text-[#121826] leading-relaxed text-sm sm:text-[15px]">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                </div>
                <figcaption className="mt-6 pt-5 border-t border-[#DFE7EF]">
                  <p className="text-[#121826] font-display font-bold text-sm">{t.name}</p>
                  <p className="text-[#52677C] text-xs mt-0.5">
                    {t.role}, {t.company}
                  </p>
                  {t.projectSlug && (
                    <Link
                      href={`/work/${t.projectSlug}`}
                      className="inline-flex items-center gap-1.5 mt-3 text-xs font-mono font-bold text-[#1565C0] hover:underline"
                    >
                      Case Study Specs <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </figcaption>
              </motion.figure>
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="max-w-3xl mx-auto"
          >
            <div className="rounded-3xl border border-[#CBD5E1] bg-white p-8 sm:p-12 text-center shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center mx-auto mb-5 text-[#1565C0]">
                <ShieldCheck className="w-6 h-6" />
              </div>

              <h3 className="text-2xl sm:text-3xl font-display font-bold text-[#121826] mb-3">
                Partner as an Enterprise Client
              </h3>

              <p className="text-[#475569] leading-relaxed text-sm sm:text-base max-w-xl mx-auto mb-8">
                Experience our transparent engineering commitment: review a working interactive prototype tailored to your business workflows before committing budget.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/book-consultation"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#121826] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white shadow-xs hover:bg-[#1E293B] transition-all w-full sm:w-auto"
                >
                  <span>Book Consultation — ₹49</span>
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#121826] hover:bg-[#F8FAFC] transition-all w-full sm:w-auto"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
