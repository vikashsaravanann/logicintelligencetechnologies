import { adminButton } from "@/components/portal/ui";
import { getConnection, googleOAuthConfigured } from "@/lib/google/account";
import { DisconnectGoogleButton } from "./DisconnectGoogleButton";

const MESSAGES: Record<string, string> = {
  connected: "Google is connected.",
  cancelled: "Google sign-in was cancelled.",
  state_mismatch: "That sign-in link expired. Try again.",
  no_refresh_token: "Google didn't grant lasting access. Try again and allow every permission.",
  not_configured: "The Google sign-in client isn't set up yet (GOOGLE_OAUTH_CLIENT_ID / SECRET).",
  failed: "Connecting failed. Try again.",
};

/** Connect one Google account: creates Meet links for consultations and reads Search Console. */
export async function GoogleConnectCard({ status, canManage }: { status?: string; canManage: boolean }) {
  const ready = googleOAuthConfigured();
  const conn = ready ? await getConnection().catch(() => null) : null;
  const msg = status ? MESSAGES[status] : undefined;
  return (
    <section className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 shadow-2xs">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[var(--lit-navy,#0B2545)]">Google account</h2>
          <p className="mt-1 text-sm text-[var(--lit-text-muted,#52677C)]">
            {conn
              ? <>Connected as <strong className="text-[var(--lit-navy,#0B2545)]">{conn.email}</strong>. Search Console, automatic Google Meet links and the Drive record folder (“LIT Records”) use this account.</>
              : "Connect the Google account that owns Search Console. It also creates Google Meet links for consultations and saves signed agreements, invoices and receipts to a “LIT Records” folder in your Drive (only files it creates)."}
          </p>
          {msg && <p className={`mt-2 text-sm font-medium ${status === "connected" ? "text-emerald-700" : "text-amber-800"}`} role="status">{msg}</p>}
        </div>
        {canManage && (
          <div className="flex shrink-0 gap-2">
            {conn ? (
              <>
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full redirect to Google sign-in */}
                <a href="/api/admin/google/connect" className={adminButton("secondary", "sm")}>Reconnect</a>
                <DisconnectGoogleButton />
              </>
            ) : (
              // eslint-disable-next-line @next/next/no-html-link-for-pages -- full redirect to Google sign-in
              <a
                href={ready ? "/api/admin/google/connect" : undefined}
                aria-disabled={!ready}
                className={adminButton("primary", "md", ready ? "" : "pointer-events-none opacity-50")}
              >
                Connect Google
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
