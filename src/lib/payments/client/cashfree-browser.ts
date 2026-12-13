"use client";

/**
 * Browser helper for Cashfree JS SDK v3. The SDK moves this same tab to
 * Cashfree's payment page (UPI apps, cards, netbanking, wallets); Cashfree then
 * sends the customer back to /api/payments/cashfree/return, which verifies the
 * payment on the server.
 */

const CASHFREE_SCRIPT = "https://sdk.cashfree.com/js/v3/cashfree.js";

interface CashfreeInstance {
  checkout(options: { paymentSessionId: string; redirectTarget?: "_self" | "_blank" | "_top" }): Promise<{ error?: { message?: string } } | undefined>;
}
type CashfreeFactory = (config: { mode: "sandbox" | "production" }) => CashfreeInstance;

declare global {
  interface Window {
    Cashfree?: CashfreeFactory;
  }
}

/** In-app browsers (WhatsApp, Instagram, Facebook, LinkedIn, Android WebView) can block the UPI app hand-off. */
const IN_APP_BROWSER = /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|LinkedInApp|Snapchat|Twitter|MicroMessenger|Line\/|GSA\/|; wv\)/i;

export function isInAppBrowser(): boolean {
  return typeof navigator !== "undefined" && IN_APP_BROWSER.test(navigator.userAgent);
}

export function preloadCashfree(): Promise<CashfreeFactory | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(null);
    if (window.Cashfree) return resolve(window.Cashfree);
    let script = document.querySelector<HTMLScriptElement>(`script[src="${CASHFREE_SCRIPT}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = CASHFREE_SCRIPT;
      script.async = true;
      document.body.appendChild(script);
    }
    const done = () => resolve(window.Cashfree ?? null);
    script.addEventListener("load", done, { once: true });
    script.addEventListener("error", () => resolve(null), { once: true });
    if (window.Cashfree) done();
  });
}

/** Opens Cashfree checkout. Resolves with an error message, or never resolves because the tab navigates away. */
export async function openCashfreeCheckout(paymentSessionId: string, mode: "sandbox" | "production"): Promise<string | null> {
  const Cashfree = await preloadCashfree();
  if (!Cashfree) return "The secure payment page could not load. Check your connection and try again.";
  const result = await Cashfree({ mode }).checkout({ paymentSessionId, redirectTarget: "_self" });
  return result?.error?.message ?? null;
}
