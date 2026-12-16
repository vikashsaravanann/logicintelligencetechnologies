"use client";

import { useState } from "react";
import { BetaRequestModal, type BetaModalTarget } from "./BetaRequestModal";

export function BetaTriggerButton({
  target,
  label = "Beta",
  className = "",
}: {
  target: BetaModalTarget;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ||
          "inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
        }
      >
        {label}
      </button>
      <BetaRequestModal target={open ? target : null} onClose={() => setOpen(false)} />
    </>
  );
}
