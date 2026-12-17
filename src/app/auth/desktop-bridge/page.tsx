"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2 } from "lucide-react";

export default function DesktopBridgePage() {
  const [loopbackUrl, setLoopbackUrl] = useState<string | null>(null);
  const [deepLinkUrl, setDeepLinkUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const sp = new URLSearchParams(window.location.search);
        let ticket = sp.get("ticket") || "";
        const portRaw = sp.get("port");
        const state = sp.get("state") || "";
        const portNum = portRaw ? Number(portRaw) : NaN;
        const validPort = Number.isInteger(portNum) && portNum >= 1024 && portNum <= 65535 ? portNum : null;

        if (!ticket) {
          const res = await fetch("/api/auth/desktop/ticket", { method: "POST", cache: "no-store" });
          if (res.ok) {
            const j = (await res.json()) as { ticket?: string };
            ticket = j.ticket || "";
          }
        }

        if (!active) return;
        if (!ticket) {
          setStatus("error");
          return;
        }

        const qs = new URLSearchParams({ ticket });
        if (state) qs.set("state", state);

        const schemeTarget = `logic-si://auth/callback?${qs.toString()}`;
        setDeepLinkUrl(schemeTarget);

        if (validPort) {
          const localTarget = `http://127.0.0.1:${validPort}/auth/callback?${qs.toString()}`;
          setLoopbackUrl(localTarget);
          setStatus("ready");
          window.location.replace(localTarget);
          return;
        }

        setStatus("ready");
        window.location.href = schemeTarget;
      } catch {
        if (active) setStatus("error");
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-white to-[#F7F9FC] px-5 text-[#121826]">
      <div className="w-full max-w-md rounded-3xl border border-[#DFE7EF] bg-white/95 p-8 text-center shadow-[0_24px_60px_rgba(11,37,69,0.12)] backdrop-blur-2xl">
        {status === "loading" && (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[#1565C0]" />
            <h1 className="text-lg font-semibold text-[#0B2545]">Completing sign-in…</h1>
            <p className="text-xs text-[#52677C]">Preparing secure handoff back to Logic Super Intelligence Desktop.</p>
          </div>
        )}

        {status === "ready" && (
          <div className="flex flex-col items-center gap-3">
            <CheckCircle2 className="h-9 w-9 text-emerald-600" />
            <h1 className="text-lg font-semibold text-[#0B2545]">Signed in cleanly</h1>
            <p className="text-xs text-[#52677C]">
              Returning automatically to Logic Super Intelligence. If the app did not come to the front, click below:
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2.5">
              {loopbackUrl ? (
                <a
                  href={loopbackUrl}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#0B2545] px-5 py-2.5 text-xs font-semibold text-white shadow-md transition hover:opacity-90"
                >
                  <span>Return to Desktop App</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
              {deepLinkUrl ? (
                <a
                  href={deepLinkUrl}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#DFE7EF] bg-white px-4 py-2.5 text-xs font-semibold text-[#0B2545] transition hover:bg-[#F7F9FC]"
                >
                  <span>Open via App Link</span>
                </a>
              ) : null}
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-3">
            <h1 className="text-lg font-semibold text-[#0B2545]">Session unavailable</h1>
            <p className="text-xs text-[#52677C]">
              Please return to the Logic Super Intelligence desktop window and sign in again.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
