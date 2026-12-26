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
        <strong>Do not send letters yet.</strong> {names.join(" and ")} {names.length === 1 ? "blocks" : "block"} our domain, so letters land in spam and many offices cannot open our website. First have the entry removed:{" "}
        <a className={LINK} href="https://check.spamhaus.org/results/?query=logicintelligencetechnologies.in" target="_blank" rel="noopener noreferrer">Spamhaus</a>,{" "}
        <a className={LINK} href="https://talosintelligence.com/reputation_center/lookup?search=logicintelligencetechnologies.in" target="_blank" rel="noopener noreferrer">Cisco Talos</a>. Until then: call, visit, or use the contact form.
      </p>
    </div>
  );
}
