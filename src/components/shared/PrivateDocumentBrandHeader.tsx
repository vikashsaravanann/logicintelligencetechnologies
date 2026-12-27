import React from "react";

export function PrivateDocumentBrandHeader({
  eyebrow = "LOGIC INTELLIGENCE TECHNOLOGIES",
  subtitle,
}: {
  eyebrow?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex flex-col items-center text-center gap-3 pb-6 mb-6 border-b border-[#DFE7EF]">
      <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
        <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
        {eyebrow}
      </span>
      <div className="flex items-center justify-center gap-3">
        <img
          src="/images/logos/circular/lit-company-uploaded.png"
          alt="Logic Intelligence Technologies"
          width={56}
          height={56}
          className="h-14 w-14 rounded-full object-cover border border-[#DFE7EF] bg-white shadow-2xs shrink-0"
        />
        <div className="text-left">
          <p className="text-base sm:text-lg font-extrabold tracking-tight text-[#121826]">
            Logic&nbsp;Intelligence&nbsp;Technologies
          </p>
          {subtitle ? (
            <p className="text-xs font-mono text-[#52677C]">{subtitle}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
