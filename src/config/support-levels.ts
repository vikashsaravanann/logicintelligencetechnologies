/** How soon a ticket gets its first answer. The support page and the client portal both show these times. */
export const SUPPORT_HOURS = "Mon to Sat, 10:00 to 19:00 IST";

export const SUPPORT_LEVELS = [
  { level: "Priority", forWhom: "Maintenance & Care plan, Priority level", firstAnswer: "4 business hours", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  { level: "Growth", forWhom: "Maintenance & Care plan, Growth level", firstAnswer: "1 business day", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  { level: "Essential", forWhom: "Maintenance & Care plan, Essential level", firstAnswer: "2 business days", badge: "bg-blue-50 text-blue-700 border-blue-200" },
  { level: "Without a plan", forWhom: "Questions about a running project or a product", firstAnswer: "1 business day", badge: "bg-slate-100 text-slate-700 border-slate-200" },
] as const;
