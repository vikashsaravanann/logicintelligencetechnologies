"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { ButtonLink } from "@/features/groundline/components/design/Button";
import { cn } from "@/features/groundline/lib/utils";

export const DOCS_HEADER_NAV = [
  { href: "/docs", label: "Overview" },
  { href: "/docs/quickstart", label: "Quickstart" },
  { href: "/docs/concepts", label: "Concepts" },
  { href: "/docs/mcp", label: "Universal MCP" },
  { href: "/docs/auth", label: "Auth & API Keys" },
  { href: "/docs/api", label: "API Reference" },
  { href: "/docs/pricing", label: "Pricing" },
  { href: "/docs/cookbook", label: "Cookbook" },
  { href: "/docs/cli", label: "Logic CLI" },
  { href: "/downloads", label: "Desktop & CLI" },
] as const;

/**
 * Dedicated Developer Docs top header styled identically to /logicvoice and /groundline:
 * crisp LIT emblem + Developer Docs on left, single-row navigation in center,
 * and Open Developer Console CTA neatly contained inside the right edge.
 */
export default function DocsHeader() {
  const pathname = usePathname() ?? "/docs";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) =>
    href === "/docs" ? pathname === "/docs" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 px-4 pt-4">
      <nav
        aria-label="Developer Documentation"
        className={cn(
          "glass-nav mx-auto flex max-w-7xl items-center justify-between gap-2 overflow-hidden rounded-full px-3 py-2 transition-shadow sm:px-5 sm:py-2.5",
          scrolled && "shadow-[0_12px_34px_rgba(22,34,59,0.12)]",
        )}
      >
        <Link href="/docs" className="shrink-0 rounded-full" aria-label="Developer Docs home">
          <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
            <Image
              src="/images/logos/circular/lit-company-uploaded.png"
              alt="Logic Intelligence Technologies"
              width={36}
              height={36}
              priority
              className="h-9 w-9 shrink-0 rounded-full object-cover"
            />
            <span className="font-sans text-[1rem] font-bold leading-none tracking-tight text-gl-ink sm:text-[1.0625rem]">
              Developer Docs
            </span>
          </span>
        </Link>

        <div className="hidden min-w-0 items-center justify-center gap-0.5 xl:flex">
          {DOCS_HEADER_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12.5px] font-medium transition hover:bg-white/70 hover:text-gl-ink",
                isActive(item.href) ? "bg-white/85 font-semibold text-gl-ink shadow-xs" : "text-gl-ink-soft",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden md:block">
            <ButtonLink href="/console" size="sm" className="whitespace-nowrap">
              <span>Open Developer Console</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </ButtonLink>
          </div>

          <button
            type="button"
            className="rounded-full p-2 text-gl-ink-soft hover:bg-white/70 xl:hidden"
            aria-expanded={open}
            aria-controls="docs-mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div
          id="docs-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Developer Documentation navigation"
          className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F1F4F8] text-[#121826] xl:hidden"
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#DFE7EF] bg-white px-4">
            <span className="inline-flex items-center gap-2.5">
              <Image
                src="/images/logos/circular/lit-company-uploaded.png"
                alt="Logic Intelligence Technologies"
                width={34}
                height={34}
                className="h-8 w-8 rounded-full object-cover"
              />
              <span className="font-sans text-[1rem] font-bold text-[#0B2545]">Developer Docs</span>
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
                {DOCS_HEADER_NAV.map((item, idx) => (
                  <div key={item.href}>
                    {idx > 0 && <div className="mx-4 h-px bg-[#E6ECF2]" />}
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={cn(
                        "flex min-h-[48px] items-center px-4 py-3 text-[15px] font-medium transition",
                        isActive(item.href)
                          ? "bg-[#EEF3F8] font-semibold text-[#0B2545]"
                          : "text-[#121826] hover:bg-[#F7F9FC]",
                      )}
                    >
                      {item.label}
                    </Link>
                  </div>
                ))}
              </div>
              <ButtonLink href="/console" size="md" className="w-full justify-center" onClick={() => setOpen(false)}>
                <span>Open Developer Console</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </ButtonLink>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
