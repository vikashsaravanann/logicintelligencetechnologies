"use client";

import { useState } from "react";
import Link from "next/link";
import { CreditCard, CalendarCheck } from "lucide-react";
import CheckoutDialog, { type CheckoutItem } from "./checkout-dialog";

interface PurchaseActionsProps {
  item: CheckoutItem;
  payLabel?: string;
  /** Topic passed to the consultation form so the client does not retype it. */
  consultTopic?: string;
  layout?: "row" | "stack";
  className?: string;
}

/**
 * The two conversion paths shown on every priced card:
 *  A. Pay the starting plan online (Cashfree)
 *  B. Book a ₹49 consultation for custom requirements
 */
export default function PurchaseActions({ item, payLabel, consultTopic, layout = "stack", className = "" }: PurchaseActionsProps) {
  const [open, setOpen] = useState<CheckoutItem | null>(null);
  return (
    <div className={`flex ${layout === "row" ? "flex-col sm:flex-row [&>*]:sm:flex-1" : "flex-col"} gap-3 ${className}`}>
      <button type="button" onClick={() => setOpen(item)} className="lit-btn-pay w-full">
        <CreditCard className="w-4 h-4" aria-hidden />
        <span>{payLabel ?? "Pay starting plan"}</span>
      </button>
      <Link
        href={`/book-consultation?topic=${encodeURIComponent(consultTopic ?? item.title)}`}
        className="lit-btn-consult w-full"
      >
        <CalendarCheck className="w-4 h-4" aria-hidden />
        <span>Book Consultation — ₹49</span>
      </Link>
      <CheckoutDialog item={open} onClose={() => setOpen(null)} />
    </div>
  );
}
