"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import LogicLoader from "./logic-loader";

/**
 * Bottom-right launcher: the Logic Voice logo, edge to edge in a circle.
 * It opens Logic Super Intelligence at /logic/new. The page is preloaded in
 * the background, and a tap shows the loading animation at once.
 */
export default function LogicLauncher() {
  const router = useRouter();
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    // Warm the route shortly after the page settles so the tap opens fast.
    const t = window.setTimeout(() => router.prefetch("/logic/new"), 1500);
    // Clear the overlay if the user comes back with the browser's Back button.
    const reset = () => setOpening(false);
    window.addEventListener("pageshow", reset);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pageshow", reset);
    };
  }, [router]);

  return (
    <>
      <Link
        href="/logic/new"
        prefetch
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          setOpening(true);
        }}
        aria-label="Ask Logic Super Intelligence"
        title="Ask Logic Super Intelligence"
        className="lit-floating-action fixed bottom-4 right-4 z-[60] block h-12 w-12 overflow-hidden rounded-full shadow-[0_10px_28px_-8px_rgba(11,37,69,0.55)] transition-transform hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0] focus-visible:ring-offset-2 sm:bottom-6 sm:right-6 sm:h-14 sm:w-14 2xl:h-16 2xl:w-16"
      >
        <Image src="/images/logos/circular/lit-logic-voice-256.png" alt="" fill sizes="64px" className="object-cover" priority={false} />
      </Link>
      {opening ? <LogicLoader overlay /> : null}
    </>
  );
}
