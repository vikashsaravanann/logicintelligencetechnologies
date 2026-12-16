"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import LogicLoader from "@/components/shared/logic-loader";

const LOGIC_ECOSYSTEM_PREFIXES = ["/logic", "/logicvoice", "/docs", "/downloads", "/console"];

function isLogicRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return LOGIC_ECOSYSTEM_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * First-paint light-background loader matching the dual-variant conic orbital animations:
 * - /logic*, /logicvoice*, /docs*, /downloads*, /console* -> Logic Super Intelligence orb
 * - Public company pages -> Logic Intelligence Technologies orb
 */
export default function InitialLoader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [darkWorkspace, setDarkWorkspace] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(false);
      return;
    }

    try {
      const saved = localStorage.getItem("logic:theme");
      const sysDark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
      const isDark = saved === "dark" || (saved === "system" && sysDark);
      const isScopedThemeRoute =
        pathname?.startsWith("/logic") ||
        pathname?.startsWith("/admin") ||
        pathname?.startsWith("/staff") ||
        pathname?.startsWith("/client") ||
        pathname?.startsWith("/engagement") ||
        pathname?.startsWith("/settings");
      if (isScopedThemeRoute && isDark) {
        setDarkWorkspace(true);
      }
    } catch {
      /* ignore storage errors */
    }

    const started = performance.now();
    const MIN_MS = 260;
    const MAX_MS = 850;

    const hide = () => {
      const elapsed = performance.now() - started;
      const wait = Math.max(0, MIN_MS - elapsed);
      window.setTimeout(() => setVisible(false), wait);
    };

    if (document.readyState === "complete") {
      hide();
    } else {
      window.addEventListener("load", hide, { once: true });
    }

    const hardCap = window.setTimeout(() => setVisible(false), MAX_MS);
    return () => {
      window.removeEventListener("load", hide);
      window.clearTimeout(hardCap);
    };
  }, [pathname]);

  const isLogic = isLogicRoute(pathname);

  return (
    <AnimatePresence mode="wait">
      {visible && (
        <motion.div
          key="lit-universal-page-loader"
          data-logic-theme={darkWorkspace ? "dark" : undefined}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: "easeInOut" }}
          className={`fixed inset-0 z-[999999] flex flex-col items-center justify-center pointer-events-none select-none ${
            darkWorkspace ? "bg-[#090B10] text-[#F8FAFC]" : "bg-white text-[#0B2545]"
          }`}
          aria-hidden="true"
        >
          <LogicLoader
            variant={isLogic ? "logic" : "company"}
            label={isLogic ? "Logic Super Intelligence" : "Logic Intelligence Technologies"}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
