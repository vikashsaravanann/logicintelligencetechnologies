import Link from "next/link";
import { ArrowRight, Wrench } from "lucide-react";
import { formatPaise } from "@/config/catalog";
import { REPAIR_FIRST_HOUR_PAISE, REPAIR_PATH } from "@/config/website-repair";

/** One-line link to the repair price list, for the services, pricing and maintenance pages. */
export function RepairBanner({ className = "" }: { className?: string }) {
  return (
    <Link
      href={REPAIR_PATH}
      className={`group flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#BFE3FA] bg-[#EAF6FF] px-6 py-5 text-center transition-colors hover:border-[#1565C0]/40 sm:flex-row sm:gap-3 ${className}`}
    >
      <Wrench className="h-5 w-5 shrink-0 text-[#1565C0]" aria-hidden />
      <span className="text-sm font-semibold leading-relaxed text-[#0B2545] sm:text-base">
        Something on your website is broken? Repairs have fixed prices, from {formatPaise(REPAIR_FIRST_HOUR_PAISE)}.
      </span>
      <ArrowRight className="hidden h-4 w-4 shrink-0 text-[#1565C0] transition-transform group-hover:translate-x-0.5 sm:block" aria-hidden />
    </Link>
  );
}

export default RepairBanner;
