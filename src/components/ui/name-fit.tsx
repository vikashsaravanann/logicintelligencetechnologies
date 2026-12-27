import type { ReactNode } from "react";
import { hasCompanyName, oneLineText } from "@/lib/brand-name";

/** For a large heading whose text comes from data: the company name stands on one line and fits a phone screen. */
export function NameFit({ children }: { children: ReactNode }) {
  if (typeof children !== "string" || !hasCompanyName(children)) return <>{children}</>;
  return (
    <>
      {children.split(/(Logic\s+Intelligence\s+Technologies)/i).map((part, i) =>
        i % 2 ? <span key={i} className="lit-name">{oneLineText(part)}</span> : part,
      )}
    </>
  );
}
