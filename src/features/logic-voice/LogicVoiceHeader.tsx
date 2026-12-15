"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Sparkles, X } from "lucide-react";
import { LOGIC_VOICE_NAV } from "./content";

/** Logic Voice section header: product brand only, LIT design. */
export default function LogicVoiceHeader() {
  const pathname = usePathname() ?? "/logicvoice";
  const [open, setOpen] = useState(false);

  // Close the drawer on navigation and lock page scroll while it is open.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => (href === "/logicvoice" ? pathname === href : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--lit-border-light,#DFE7EF)] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/logicvoice" className="flex min-w-0 items-center gap-3" aria-label="Logic Voice home">
          <Image
            src="/images/logos/products/logic-voice.webp"
            alt=""
            width={40}
            height={40}
            className="h-9 w-9 shrink-0 rounded-xl object-cover sm:h-10 sm:w-10"
            priority
          />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-extrabold tracking-tight text-[#121826] sm:text-base">Logic Voice</span>
            <span className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-[#1565C0] sm:text-[11px]">
              Voice Intelligence
            </span>
          </span>
        </Link>

        <nav aria-label="Logic Voice" className="hidden items-center gap-1 xl:flex">
          {LOGIC_VOICE_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-[12px] font-bold uppercase tracking-[0.08em] transition-colors ${
                isActive(item.href) ? "bg-[#E7F3FF] text-[#1565C0]" : "text-[#52677C] hover:bg-slate-100 hover:text-[#121826]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/logic/new"
            className="hidden items-center gap-2 rounded-xl bg-[var(--lit-navy,#0B2545)] px-4 py-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-[#1565C0] sm:inline-flex"
          >
            <Sparkles className="h-4 w-4 text-[#45D9D2]" aria-hidden />
            Try Logic AI
          </Link>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--lit-navy,#0B2545)] transition-colors hover:bg-slate-100 xl:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open Logic Voice menu"
            aria-expanded={open}
            aria-controls="logicvoice-menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.button
              type="button"
              aria-label="Close menu"
              className="fixed inset-0 z-[60] bg-slate-900/30 xl:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              id="logicvoice-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Logic Voice navigation"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="fixed right-0 top-0 z-[70] h-[100dvh] w-[max(50vw,220px)] max-w-[360px] overflow-y-auto overscroll-contain border-l border-[#DFE7EF] bg-white shadow-2xl shadow-slate-900/20 xl:hidden"
            >
              <div className="sticky top-0 flex h-14 items-center justify-between border-b border-[#DFE7EF] bg-white/95 px-4 backdrop-blur-sm">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#52677C]">Logic Voice</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DFE7EF] text-[var(--lit-navy,#0B2545)] hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex flex-col px-4 pb-10 pt-3" aria-label="Logic Voice pages">
                {LOGIC_VOICE_NAV.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={`flex min-h-[44px] items-center py-3 text-[13px] font-bold uppercase tracking-[0.1em] ${
                      isActive(item.href) ? "text-[#1565C0]" : "text-[#121826] hover:text-[#1565C0]"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="mt-4 flex flex-col gap-2 border-t border-[#DFE7EF] pt-4">
                  <Link href="/logic/new" className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--lit-navy,#0B2545)] px-4 text-[12px] font-bold uppercase tracking-[0.08em] text-white">
                    <Sparkles className="h-4 w-4 text-[#45D9D2]" aria-hidden /> Try Logic AI
                  </Link>
                  <Link href="/" className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#CBD5E1] px-4 text-[12px] font-bold uppercase tracking-[0.08em] text-[#121826]">
                    Company website
                  </Link>
                </div>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
