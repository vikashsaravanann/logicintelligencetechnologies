import Link from "next/link";
import { Home, Compass, MessageSquare } from "lucide-react";
import { COMPANY } from "@/config/company";

export default function NotFound() {
  return (
    <main id="main-content" className="min-h-screen bg-white text-[#121826] flex flex-col items-center justify-center relative overflow-hidden px-6 py-24">
      <div className="relative z-10 max-w-xl text-center flex flex-col items-center rounded-3xl border border-[#dfe7ef] bg-white p-10 shadow-sm">
        <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#f1ecff] text-[#6d4aff] text-xs font-semibold uppercase tracking-wider mb-6">
          Error 404 · Page Not Found
        </span>

        <h1 className="font-display text-7xl sm:text-8xl font-bold text-[#121826] tracking-tight mb-4">
          404
        </h1>

        <p className="text-xl sm:text-2xl font-bold text-[#121826] mb-3">
          Lost in the Digital Architecture?
        </p>

        <p className="text-sm sm:text-base text-[#52677c] mb-8 leading-relaxed max-w-md">
          The page or asset you are looking for has been relocated or does not exist on {COMPANY.displayName}.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#121826] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1e293b] transition-colors"
          >
            <Home className="w-4 h-4" />
            Home
          </Link>
          <Link
            href="/services"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#dfe7ef] bg-white px-6 py-3 text-sm font-semibold text-[#121826] hover:bg-[#f7f9fc] transition-colors"
          >
            <Compass className="w-4 h-4" />
            Solutions
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#dfe7ef] bg-white px-6 py-3 text-sm font-semibold text-[#121826] hover:bg-[#f7f9fc] transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            Contact Us
          </Link>
        </div>
      </div>
    </main>
  );
}
