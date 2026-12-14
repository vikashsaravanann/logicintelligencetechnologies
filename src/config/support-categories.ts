/** Issue types on the support form, each with quick checks to try before raising a ticket. */
export const SUPPORT_CATEGORIES = [
  {
    key: "website",
    label: "Website or app not working",
    tips: [
      "Refresh the page, or open it in a private window to rule out an old cached version.",
      "Try a different browser or device to see if the problem follows you.",
      "Note the page address and what you clicked just before it went wrong.",
    ],
  },
  {
    key: "payment",
    label: "Payment or invoice",
    tips: [
      "If money left your account but the page did not update, wait 15 minutes and check your email: we confirm every payment automatically.",
      "Do not pay again for the same order. Keep the order number (it starts with LIT-ORD).",
      "Invoices and receipts are in your profile under Billing.",
    ],
  },
  {
    key: "account",
    label: "Login or account",
    tips: [
      "Use Forgot password on the sign-in page to get a reset link by email.",
      "Check your spam folder for the sign-in code or reset email.",
      "Sign in with the same email you used to book or pay.",
    ],
  },
  {
    key: "project",
    label: "My project or a change request",
    tips: [
      "Open your project in your profile to see its current stage and any pending approvals.",
      "For new features, a change request in your project page keeps the scope and cost clear.",
    ],
  },
  {
    key: "product",
    label: "A LIT product (Logic Voice, VoiceShield, Health Care, Groundline, Campus Drivers)",
    tips: [
      "Note which product, which screen, and the time the problem happened.",
      "If several users are affected, choose High or Critical severity below.",
    ],
  },
  {
    key: "other",
    label: "Something else",
    tips: ["Tell us what you expected to happen and what happened instead."],
  },
] as const;

export type SupportCategoryKey = (typeof SUPPORT_CATEGORIES)[number]["key"];
export const SUPPORT_CATEGORY_KEYS = SUPPORT_CATEGORIES.map((c) => c.key) as [SupportCategoryKey, ...SupportCategoryKey[]];
