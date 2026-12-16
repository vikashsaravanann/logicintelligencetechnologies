"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Sparkles, X } from "lucide-react";
import { ButtonLink } from "@/features/groundline/components/design/Button";
import { cn } from "@/features/groundline/lib/utils";
import { LOGIC_VOICE_NAV } from "./content";

/** Logic Voice header, built the same way as Groundline's: a floating glass bar with the logo and name. */
export default function LogicVoiceHeader() {
  const pathname = usePathname() ?? "/logicvoice";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) => (href === "/logicvoice" ? pathname === href : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 px-4 pt-4">
      <nav
        aria-label="Logic Voice"
        className={cn(
          "glass-nav mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full px-3 py-2.5 transition-shadow sm:px-5",
          scrolled && "shadow-[0_12px_34px_rgba(22,34,59,0.12)]",
        )}
      >
        <Link href="/logicvoice" className="rounded-full" aria-label="Logic Voice home">
          <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
            <Image src="/images/logos/circular/lit-logic-voice-256.png" alt="" width={40} height={40} priority className="h-9 w-9 shrink-0 rounded-full object-cover sm:h-10 sm:w-10" />
            <span className="font-sans text-[1.0625rem] font-bold leading-none tracking-tight text-gl-ink sm:text-xl">Logic Voice</span>
          </span>
        </Link>

        <div className="hidden items-center gap-0.5 xl:flex">
          {LOGIC_VOICE_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "rounded-full px-2.5 py-2 text-sm font-medium transition hover:bg-white/70 hover:text-gl-ink",
                isActive(item.href) ? "bg-white/75 text-gl-ink" : "text-gl-ink-soft",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden md:block">
          <ButtonLink href="/logic/new" size="sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Try Logic Super Intelligence
          </ButtonLink>
        </div>

        <button
          type="button"
          className="rounded-full p-2 text-gl-ink-soft hover:bg-white/70 xl:hidden"
          aria-expanded={open}
          aria-controls="lv-mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div
          id="lv-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Logic Voice navigation"
          className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F1F4F8] text-[#121826] xl:hidden"
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#DFE7EF] bg-white px-4">
            <span className="inline-flex items-center gap-2.5">
              <Image src="/images/logos/circular/lit-logic-voice-256.png" alt="" width={36} height={36} className="h-8 w-8 rounded-full object-cover" />
              <span className="font-sans text-[1rem] font-bold text-[#0B2545]">Logic Voice</span>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="grid h-9 w-9 place-items-center rounded-full border border-[#DFE7EF] bg-white text-[#0B2545]"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
            <div className="mx-auto w-full max-w-2xl space-y-4">
              <div className="overflow-hidden rounded-[26px] border border-[#DFE7EF] bg-white">
                {LOGIC_VOICE_NAV.map((item, idx) => (
                  <div key={item.href}>
                    {idx > 0 && <div className="mx-4 h-px bg-[#E6ECF2]" />}
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={cn(
                        "flex min-h-[48px] items-center justify-between px-4 py-3 text-[15px] font-medium transition",
                        isActive(item.href)
                          ? "bg-[#EEF3F8] font-semibold text-[#0B2545]"
                          : "text-[#121826] hover:bg-[#F7F9FC]",
                      )}
                    >
                      <span>{item.label}</span>
                    </Link>
                  </div>
                ))}
              </div>
              <ButtonLink href="/logic/new" size="md" className="w-full justify-center" onClick={() => setOpen(false)}>
                <Sparkles className="h-4 w-4" aria-hidden /> Try Logic Super Intelligence
              </ButtonLink>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
