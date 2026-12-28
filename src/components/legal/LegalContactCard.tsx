import { COMPANY } from "@/config/company";

/**
 * One contact block for every legal page, filled from company config so the
 * entity name, MSME number, phone and email never drift between pages.
 */
export function LegalContactCard() {
  const tel = COMPANY.phone.replace(/\s/g, "");
  return (
    <div className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 text-sm sm:p-8 text-[#334155]">
      <h2 className="text-lg font-bold text-[#0B2545]">Contact for legal and privacy questions</h2>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#52677C]">Business</dt>
          <dd>
            {COMPANY.nameOnOneLine} (MSME {COMPANY.registration.msmeUdyamNumber})
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#52677C]">Address</dt>
          <dd>{COMPANY.address}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#52677C]">Email</dt>
          <dd>
            <a href={`mailto:${COMPANY.email}`} className="break-all font-semibold text-[#1565C0] underline">
              {COMPANY.email}
            </a>
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#52677C]">Phone / WhatsApp</dt>
          <dd>
            <a href={`tel:${tel}`} className="font-semibold text-[#1565C0] underline">
              {COMPANY.phone}
            </a>
          </dd>
        </div>
      </dl>
    </div>
  );
}
