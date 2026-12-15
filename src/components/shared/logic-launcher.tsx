import Image from "next/image";
import Link from "next/link";

/**
 * Bottom-right launcher: the Logic Voice logo, edge to edge in a circle.
 * It opens Logic Super Intelligence at /logic (no pop-up chat).
 */
export default function LogicLauncher() {
  return (
    <Link
      href="/logic/new"
      aria-label="Ask Logic Super Intelligence"
      title="Ask Logic Super Intelligence"
      className="lit-floating-action fixed bottom-4 right-4 z-[60] block h-12 w-12 overflow-hidden rounded-full shadow-[0_10px_28px_-8px_rgba(11,37,69,0.55)] transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0] focus-visible:ring-offset-2 sm:bottom-6 sm:right-6 sm:h-14 sm:w-14 2xl:h-16 2xl:w-16"
    >
      <Image src="/images/logos/circular/lit-logic-voice-256.png" alt="" fill sizes="64px" className="object-cover" priority={false} />
    </Link>
  );
}
