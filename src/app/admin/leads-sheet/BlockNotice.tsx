import { TriangleAlert } from "lucide-react";
import { blockedBy } from "@/lib/ops/domain-reputation";

const LINK = "font-semibold underline underline-offset-2";

/** Stands above the sheet only while a protective filter blocks our own domain. */
export async function BlockNotice() {
  const names = await blockedBy().catch((): string[] => []);
  if (!names.length) return null;
  return (
    <div role="alert" className="flex gap-3 rounded-2xl border border-[#F2B8B5] bg-[#FFF4F3] p-4 text-sm leading-relaxed text-[#7A1B14]">
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <p>
        <strong>Look at Spamhaus before you send letters.</strong> {names.join(" and ")} {names.length === 1 ? "blocks" : "block"} our domain. Often an entry at Spamhaus is behind it, and then letters land in spam. Open the{" "}
        <a className={LINK} href="https://check.spamhaus.org/results/?query=logicintelligencetechnologies.in" target="_blank" rel="noopener noreferrer">check of our domain</a>. If it shows a listing, wait: call, visit, or use the contact form until the entry is gone. If it shows none, you can send.
      </p>
    </div>
  );
}
