import { TriangleAlert } from "lucide-react";
import { listedAtSpamhaus } from "@/lib/ops/domain-reputation";

/** Stands above the sheet only while Spamhaus lists our own domain: then letters land in spam. */
export async function BlockNotice() {
  if (!(await listedAtSpamhaus().catch(() => false))) return null;
  return (
    <div role="alert" className="flex gap-3 rounded-2xl border border-[#F2B8B5] bg-[#FFF4F3] p-4 text-sm leading-relaxed text-[#7A1B14]">
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <p>
        <strong>Please send no letters today.</strong> Spamhaus lists our domain, so letters would land in spam. Ask them on{" "}
        <a className="font-semibold underline underline-offset-2" href="https://check.spamhaus.org/results/?query=logicintelligencetechnologies.in" target="_blank" rel="noopener noreferrer">their website</a> to remove the entry. This box goes away by itself when it is gone. Until then: call, visit, or use WhatsApp.
      </p>
    </div>
  );
}
