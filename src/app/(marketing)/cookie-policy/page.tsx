import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalTable, LegalLink } from "@/components/legal/LegalFrame";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";
import { CookiePreferencesButton } from "@/components/legal/CookiePreferencesModal";
import { COMPANY } from "@/config/company";

export const metadata: Metadata = {
  title: "Cookie Policy | Logic Intelligence Technologies",
  description:
    "Which cookies and browser storage Logic Intelligence Technologies uses. Sign-in cookies, stored preferences, visit counts without cookies and no advertising trackers.",
  alternates: { canonical: "/cookie-policy" },
};

const NAME = COMPANY.nameOnOneLine;

/** Name, kind, what for, how long. */
const COOKIES: [string, string, string, string][] = [
  ["sb-…-auth-token", "Cookie, needed", "Keeps you signed in.", "Until you sign out or the sign-in expires"],
  ["lit_return_to", "Cookie, needed", "Brings you back to your page after you sign in.", "15 minutes"],
  ["Desktop sign-in cookie", "Cookie, needed", "Finishes a sign-in that you started from our desktop app or command line tool.", "5 minutes"],
  ["lit:account", "Browser storage", "Your name, email and picture link, so that the header shows your account at once.", "Until you sign out or clear it"],
  ["lit:last_auth_method, lit:settings-return", "Browser storage", "How you signed in last and the page to return to from Settings.", "Until cleared; the return page until you close the tab"],
  ["theme, lit-currency, sound and vibration settings", "Browser storage", "Your choices for look, currency, sound and vibration.", "Until you clear it"],
  ["lit:sent-forms", "Browser storage", "Remembers that you sent a form. No name, email or other personal data.", "Until you clear it"],
  ["lit_cookie_preferences_v1, cookieConsent", "Browser storage", "Remembers your privacy choice and that you closed the cookie note.", "Until you clear it"],
  ["logic:…, lit-logic-ux", "Browser storage", "Logic Super Intelligence: look, chosen model, side bar, unsent drafts and first-visit notes.", "Until you clear it"],
];

export default function CookiePolicyPage() {
  return (
    <LegalFrame eyebrow="Cookies" title="Cookie Policy" description="Which cookies and browser storage we use, and what we do not use.">
      <LegalSection title="1. In short">
        <p>
          {NAME} uses cookies to sign you in and stores your choices in your browser. We use no advertising cookies, no advertising pixels and no Google
          Analytics.
        </p>
      </LegalSection>

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-[#121826]">2. What is stored</h2>
        <LegalTable head={["Name", "Kind", "What for", "How long"]} rows={COOKIES} />
      </div>

      <LegalSection title="3. Visit counts and payment pages">
        <p>
          We count page visits and measure page speed with the tools of our hosting company, Vercel. They set no cookies. They run on our pages whatever you
          choose in the privacy window.
        </p>
        <p>
          Separately from that, when a page breaks your browser sends us the error so that we can repair it. This one does follow your choice: turn off
          &ldquo;Reliability and speed reports&rdquo; in the privacy window and this browser sends us nothing at all.
        </p>
        <p>
          On a payment page, the company that handles the payment opens its own payment window. It may set cookies or storage of its own to protect the
          payment.
        </p>
      </LegalSection>

      <LegalSection title="4. Your control">
        <p>
          You can block or delete cookies and storage in your browser. Without the sign-in cookie you cannot sign in; public pages still work.
        </p>
        <CookiePreferencesButton
          label="Your privacy choices"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DFE7EF] bg-white px-4 text-sm font-semibold text-[#0B2545] hover:bg-[#F7F9FC]"
        />
      </LegalSection>

      <ProductLegalSection
        title="5. Our products"
        items={[
          { product: "Groundline", href: "/groundline", text: <>No cookies of its own. The picture and the results stay in the memory of the page and are gone when you leave or reload it.</> },
          { product: "Logic Voice", href: "/logicvoice", text: <>No cookies of its own on these information pages.</> },
          { product: "Logic Super Intelligence", href: "/logic/new", text: <>The sign-in cookie and the browser storage named above. Your settings are saved in your account.</> },
        ]}
      />

      <p className="text-sm">
        Related: <LegalLink href="/privacy">Privacy Policy</LegalLink> · <LegalLink href="/contact">Contact us</LegalLink>
      </p>
    </LegalFrame>
  );
}
