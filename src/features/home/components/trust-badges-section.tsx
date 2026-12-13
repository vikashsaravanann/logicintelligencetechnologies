"use client";

import { Clock, Code2, Rocket, Presentation, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";

export default function TrustBadgesSection() {
  const trustElements = [
    {
      icon: Code2,
      title: "Full-Stack Architecture",
      desc: "Engineered with Next.js App Router, TypeScript, and hardened PostgreSQL backends.",
    },
    {
      icon: Clock,
      title: "24h Engineering Response",
      desc: "Direct communication with systems engineering within 24 business hours.",
    },
    {
      icon: Rocket,
      title: "Deterministic Milestones",
      desc: "Transparent scope, daily progress updates, and zero unexpected charges.",
    },
    {
      icon: Presentation,
      title: "Book Consultation",
      desc: "Review your functional system architecture before financial commitment.",
      isLink: true,
      href: "/book-consultation",
    },
  ];

  return (
    <section className="py-16 md:py-20 bg-[#F8FAFC] border-b border-[#DFE7EF] relative z-10">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {trustElements.map((item, i) => {
            const content = (
              <>
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center shrink-0 text-[#1565C0] mb-4 transition-transform group-hover:scale-105">
                  <item.icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-display font-bold text-[#121826] mb-1.5">{item.title}</h3>
                <p className="text-xs text-[#475569] font-medium leading-relaxed">{item.desc}</p>
              </>
            );

            const containerClass =
              "group flex flex-col p-6 rounded-2xl border border-[#DFE7EF] bg-white hover:border-[#1565C0]/40 transition-all duration-200 h-full text-left shadow-2xs hover:shadow-md";

            return (
              <motion.div
                key={i}
                initial={{ opacity: 1, y: 0 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: i * 0.08 }}
                className="h-full"
              >
                {item.isLink ? (
                  <Link href={item.href!} className={`${containerClass} border-[#CBD5E1]`}>
                    {content}
                    <div className="mt-4 text-xs font-mono font-bold text-[#1565C0] flex items-center gap-1.5 group-hover:translate-x-1 transition-transform">
                      <span>Book Consultation — ₹49</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </Link>
                ) : (
                  <div className={containerClass}>{content}</div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
