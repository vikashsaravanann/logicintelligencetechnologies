"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

import { ButtonLink } from "@/features/groundline/components/design/Button";
import { Wordmark } from "@/features/groundline/components/brand/Logo";
import { cn } from "@/features/groundline/lib/utils";

const NAV = [
  { label: "Home", href: "/groundline", match: "/groundline" },
  { label: "How it works", href: "/groundline/how-it-works", match: "/groundline/how-it-works" },
  { label: "Features", href: "/groundline/features", match: "/groundline/features" },
  { label: "About", href: "/groundline/about", match: "/groundline/about" },
  { label: "Safety", href: "/security", match: "/security" },
];

export function AppHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 px-4 pt-4">
      <nav
        aria-label="Primary"
        className={cn(
          "glass-nav mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full px-3 py-2.5 transition-shadow sm:px-5",
          scrolled && "shadow-[0_12px_34px_rgba(22,34,59,0.12)]",
        )}
      >
        <Link href="/groundline" className="rounded-full" aria-label="Groundline home">
          <Wordmark />
        </Link>

        <div className="hidden items-center gap-0.5 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.match ? "page" : undefined}
              className={cn(
                "rounded-full px-2 py-2 text-xs font-medium transition hover:bg-white/70 hover:text-gl-ink xl:px-2.5 xl:text-sm",
                pathname === item.match ? "bg-white/75 text-gl-ink" : "text-gl-ink-soft",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden md:block">
          <ButtonLink href="/groundline/studio" size="sm">
            Open Studio
          </ButtonLink>
        </div>

        <button
          type="button"
          className="rounded-full p-2 text-gl-ink-soft hover:bg-white/70 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Groundline navigation"
          className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F1F4F8] text-[#121826] lg:hidden"
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#DFE7EF] bg-white px-4">
            <Wordmark />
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
                {NAV.map((item, idx) => (
                  <div key={item.href}>
                    {idx > 0 && <div className="mx-4 h-px bg-[#E6ECF2]" />}
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={pathname === item.match ? "page" : undefined}
                      className={cn(
                        "flex min-h-[48px] items-center justify-between px-4 py-3 text-[15px] font-medium transition",
                        pathname === item.match
                          ? "bg-[#EEF3F8] font-semibold text-[#0B2545]"
                          : "text-[#121826] hover:bg-[#F7F9FC]",
                      )}
                    >
                      <span>{item.label}</span>
                    </Link>
                  </div>
                ))}
              </div>
              <ButtonLink href="/groundline/studio" size="md" className="w-full justify-center" onClick={() => setOpen(false)}>
                Open Studio
              </ButtonLink>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
