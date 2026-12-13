"use client";

import { motion } from "framer-motion";
import { MessageCircle, Mail, Phone, Calendar, ArrowUpRight } from "lucide-react";
import { COMPANY } from "@/config/company";

export default function ConnectSection() {
  const channels = [
    {
      icon: MessageCircle,
      label: "Direct WhatsApp",
      val: COMPANY.whatsappNumber,
      href: `https://wa.me/${COMPANY.whatsappNumber.replace(/\D/g, "")}`,
      desc: "Fastest response from engineering",
    },
    {
      icon: Mail,
      label: "Official Email",
      val: COMPANY.email,
      href: `mailto:${COMPANY.email}`,
      desc: "Direct RFP & technical enquiries",
    },
    {
      icon: Phone,
      label: "Direct Phone",
      val: COMPANY.phone,
      href: `tel:${COMPANY.phone}`,
      desc: "Engineering desk in Coimbatore",
    },
    {
      icon: Calendar,
      label: "Book Consultation — ₹49",
      val: "Schedule Live Session",
      href: "/book-consultation",
      desc: "Architecture scoping session",
    },
  ];

  return (
    <section className="py-20 md:py-28 relative overflow-hidden bg-white border-b border-[#DFE7EF]">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 1, y: 0 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="mb-14 max-w-2xl mx-auto space-y-3"
        >
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Direct Communications Desk
          </span>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#121826] tracking-tight leading-[1.08]">
            Connect Directly With Engineering
          </h2>

          <p className="text-[#475569] text-sm sm:text-base leading-relaxed">
            Reach out directly to systems engineering and leadership through your preferred channel.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {channels.map((item, i) => (
            <motion.a
              key={i}
              href={item.href}
              initial={{ opacity: 1, y: 0 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: i * 0.08 }}
              className="group bg-[#F8FAFC] border border-[#DFE7EF] rounded-3xl p-6 flex flex-col items-center justify-between text-center hover:bg-white hover:border-[#1565C0]/40 hover:shadow-md transition-all duration-200"
            >
              <div className="w-11 h-11 rounded-xl bg-white border border-[#DFE7EF] flex items-center justify-center text-[#1565C0] mb-4 transition-transform group-hover:scale-105">
                <item.icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-[#121826] font-display font-bold text-base mb-1">{item.label}</h3>
                <p className="mb-1 max-w-full break-all font-mono text-xs font-semibold leading-relaxed text-[#1565C0]">
                  {item.val}
                </p>
                <p className="text-[11px] text-[#52677C]">{item.desc}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-[#DFE7EF] w-full flex items-center justify-center gap-1 text-[11px] font-mono uppercase tracking-wider text-[#121826] font-bold group-hover:text-[#1565C0] transition-colors">
                <span>Open Channel</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </div>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
}
