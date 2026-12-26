"use client";

import { useId, useState } from "react";
import { CheckCircle2, Search, TriangleAlert } from "lucide-react";
import { findForeignLinks } from "@/lib/repair/foreign-links";

type Result = ReturnType<typeof findForeignLinks>;

/** Looks through pasted page code for casino links. Everything happens in the browser: no request, no storage. */
export function CasinoLinkChecker() {
  const id = useId();
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const found = result?.links.length ?? 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setResult(findForeignLinks(code));
      }}
      className="rounded-2xl border border-[#BFE3FA] bg-white p-5 shadow-sm sm:p-7"
    >
      <label htmlFor={id} className="block text-center text-base font-bold text-[#121826]">
        Paste the code of your page here
      </label>
      <p id={`${id}-hint`} className="mx-auto mt-1.5 max-w-xl text-center text-xs leading-relaxed text-[#52677C] sm:text-sm">
        The check runs in your browser. Your code is not sent to us and not saved.
      </p>
      <textarea
        id={id}
        aria-describedby={`${id}-hint`}
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          setResult(null);
        }}
        rows={7}
        spellCheck={false}
        placeholder="<!DOCTYPE html> ..."
        className="mt-4 w-full resize-y rounded-xl border border-[#DFE7EF] bg-[#F7F9FC] p-3 font-mono text-xs text-[#121826] outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/20"
      />
      <button
        type="submit"
        disabled={!code.trim()}
        className="mx-auto mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#121826] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:bg-[#94A3B8] sm:w-auto"
      >
        <Search className="h-4 w-4" aria-hidden />
        Check this code
      </button>

      <div aria-live="polite">
        {result ? (
          <div className={`mt-5 rounded-xl border p-4 text-sm sm:p-5 ${found ? "border-[#F5C2C0] bg-[#FFF5F5]" : "border-[#BFE3FA] bg-[#EAF6FF]"}`}>
            <p className="flex items-center justify-center gap-2 text-center font-bold text-[#121826]">
              {found ? <TriangleAlert className="h-5 w-5 shrink-0 text-[#C62828]" aria-hidden /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0E7A74]" aria-hidden />}
              {found
                ? `${found} suspicious ${found === 1 ? "link" : "links"} among ${result.checked} links`
                : result.checked
                  ? `No casino link among ${result.checked} links`
                  : "This code contains no links. Did you copy the whole page?"}
            </p>
            {found ? (
              <>
                <ul className="mt-3 max-h-64 space-y-1.5 overflow-y-auto">
                  {result.links.map((l, i) => (
                    <li key={`${l.host}-${i}`} className="break-all rounded-lg border border-[#F5C2C0]/60 bg-white px-3 py-2 text-xs text-[#334155]">
                      <strong className="text-[#121826]">{l.host}</strong>
                      {l.text ? `: ${l.text}` : ""}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-center text-xs leading-relaxed text-[#52677C]">Please do not open these addresses. If you did not place the links, follow the steps below.</p>
              </>
            ) : result.checked ? (
              <p className="mt-2 text-center text-xs leading-relaxed text-[#52677C]">This covers the one page that you pasted. Hidden pages of their own do not show up here, so search Google for your address and the word casino, too.</p>
            ) : null}
          </div>
        ) : null}
      </div>
    </form>
  );
}

export default CasinoLinkChecker;
