import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { adminButton } from "@/components/portal/ui";
import { COMPANY } from "@/config/company";
import { isConfirmLinkType, isTokenHash } from "@/lib/auth/confirm-link";
import { safeNextPath } from "@/lib/auth/safe-next";

export const metadata: Metadata = {
  title: "Confirm your email",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * Opened from an invitation email. The one-time code is used only when the button is pressed,
 * so an email scanner that opens the link does not use it up.
 */
export default async function ConfirmPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token_hash: token, type, next, failed } = await searchParams;
  const valid = !failed && isTokenHash(token) && isConfirmLinkType(type);
  return (
    <main className="flex min-h-[100svh] items-center justify-center bg-[var(--lit-cloud,#F7F9FC)] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 text-center shadow-sm sm:p-8">
        <Image src={COMPANY.logoIconPath} alt={COMPANY.displayName} width={56} height={56} className="mx-auto rounded-xl" />
        <h1 className="mt-5 text-xl font-bold text-[var(--lit-navy,#0B2545)]">{valid ? "Activate your account" : "This link no longer works"}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">
          {valid
            ? "Press Continue to confirm your email address. Next you see your permissions and choose your own password."
            : `The link was already used or is too old. Ask ${COMPANY.founder.name} to send the invitation again, or sign in if your account is already active.`}
        </p>
        {valid ? (
          <form method="post" action="/auth/confirm/open" className="mt-6">
            <input type="hidden" name="token_hash" value={token} />
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="next" value={safeNextPath(typeof next === "string" ? next : null, "/")} />
            <button type="submit" className={adminButton("primary", "md", "w-full")}>Continue</button>
          </form>
        ) : (
          <Link href="/login" className={adminButton("primary", "md", "mt-6 w-full")}>Go to sign in</Link>
        )}
      </div>
    </main>
  );
}
