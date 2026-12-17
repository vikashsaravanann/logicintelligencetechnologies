import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getSignedInUser } from "@/lib/logic/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SwirlingParticleBackdrop } from "@/components/oauth/SwirlingParticleBackdrop";
import { AuthorizeClient } from "./AuthorizeClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Authorize Application | Logic Intelligence Technologies",
  robots: { index: false, follow: false },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

export default async function OAuthAuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const pick = (k: string) => {
    const v = sp[k];
    return typeof v === "string" ? v : Array.isArray(v) ? v[0] ?? "" : "";
  };

  const clientId = pick("client_id");
  const redirectUri = pick("redirect_uri");
  const codeChallenge = pick("code_challenge");
  const method = pick("code_challenge_method");
  const state = pick("state");
  const scope = pick("scope") || "mcp:read mcp:ask";
  const resource = pick("resource");
  const display = pick("display");
  const switchAccount = pick("switch_account") === "1";

  const user = await getSignedInUser();
  if (!user) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      if (typeof v === "string") qs.set(k, v);
    }
    redirect(`/login?next=${encodeURIComponent(`/oauth/authorize?${qs.toString()}`)}`);
  }

  if (!clientId || !redirectUri || !codeChallenge || method !== "S256") {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-white px-4 py-12 text-[#121826] dark:bg-black dark:text-[#F8FAFC]">
        <SwirlingParticleBackdrop />
        <div className="relative z-10 max-w-md rounded-3xl border border-[#DFE7EF] bg-white/90 p-6 text-center shadow-xl backdrop-blur-xl dark:border-[#27272D] dark:bg-[#121215]/90">
          <h1 className="mb-2 text-lg font-semibold">Invalid OAuth 2.1 Request</h1>
          <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-400">
            This authorization request is missing required PKCE S256 parameters (`client_id`, `redirect_uri`, `code_challenge`, `code_challenge_method=S256`).
          </p>
          <Link href="/docs/mcp" className="text-sm font-medium text-sky-600 underline dark:text-sky-400">
            View MCP Setup Guide
          </Link>
        </div>
      </main>
    );
  }

  const { data: client } = await db
    .from("oauth_clients")
    .select("client_id, client_name, redirect_uris")
    .eq("client_id", clientId)
    .maybeSingle();

  const validRedirect =
    client && Array.isArray(client.redirect_uris) && client.redirect_uris.includes(redirectUri);

  if (!validRedirect) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-white px-4 py-12 text-[#121826] dark:bg-black dark:text-[#F8FAFC]">
        <SwirlingParticleBackdrop />
        <div className="relative z-10 max-w-md rounded-3xl border border-[#DFE7EF] bg-white/90 p-6 text-center shadow-xl backdrop-blur-xl dark:border-[#27272D] dark:bg-[#121215]/90">
          <h1 className="mb-2 text-lg font-semibold">Unregistered Redirect URI</h1>
          <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-400">
            The client <span className="font-mono">{clientId}</span> does not have <span className="break-all font-mono">{redirectUri}</span> registered.
          </p>
          <Link href="/docs/mcp" className="text-sm font-medium text-sky-600 underline dark:text-sky-400">
            View MCP Setup Guide
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-x-hidden overflow-y-auto bg-[#F8FAFC] px-3.5 py-6 text-[#121826] sm:px-6 sm:py-12 dark:bg-black dark:text-[#F8FAFC]">
      <SwirlingParticleBackdrop />
      <div className="relative z-10 w-full max-w-[880px]">
        <AuthorizeClient
          userEmail={user.email ?? "Authenticated User"}
          clientName={(client.client_name as string | undefined) || "Logic CLI"}
          clientId={client.client_id as string}
          redirectUri={redirectUri}
          codeChallenge={codeChallenge}
          codeChallengeMethod="S256"
          state={state || undefined}
          scope={scope}
          resource={resource || undefined}
          preferCodeScreen={display === "code" || redirectUri === "urn:ietf:wg:oauth:2.0:oob"}
          promptAccountSwitch={switchAccount}
        />
      </div>
    </main>
  );
}
