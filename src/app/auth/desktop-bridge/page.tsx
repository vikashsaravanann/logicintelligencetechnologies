"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { getClientSupabase } from "@/lib/supabase/client";

export default function DesktopBridgePage() {
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const supabase = getClientSupabase();
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        const sess = data.session;
        if (!sess?.access_token || !sess?.refresh_token) {
          setStatus("error");
          return;
        }
        const qs = new URLSearchParams({
          access_token: sess.access_token,
          refresh_token: sess.refresh_token,
        });
        const target = `logic-si://auth/callback?${qs.toString()}`;
        setDeepLink(target);
        setStatus("ready");
        window.location.href = target;
      } catch {
        if (active) setStatus("error");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0B0F] px-5 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/5 p-8 text-center shadow-2xl backdrop-blur-2xl">
        {status === "loading" && (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
            <h1 className="text-lg font-semibold">Completing sign-in…</h1>
            <p className="text-xs text-neutral-400">Handing session safely to Logic Super Intelligence Desktop.</p>
          </div>
        )}

        {status === "ready" && deepLink && (
          <div className="flex flex-col items-center gap-3">
            <CheckCircle2 className="h-9 w-9 text-emerald-400" />
            <h1 className="text-lg font-semibold">Signed in cleanly</h1>
            <p className="text-xs text-neutral-400">
              Your desktop window should open automatically. If it did not switch focus, click below:
            </p>
            <a
              href={deepLink}
              className="mt-2 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-2.5 text-xs font-semibold text-neutral-950 transition hover:opacity-90"
            >
              <span>Return to Logic Super Intelligence</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-3">
            <h1 className="text-lg font-semibold">Session unavailable</h1>
            <p className="text-xs text-neutral-400">
              Please return to the Logic Super Intelligence desktop window and sign in again.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
