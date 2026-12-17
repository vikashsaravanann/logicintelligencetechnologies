"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import LogicApp from "@/features/logic-ai/LogicApp";
import { useLogicTheme, useSyncDocumentTheme } from "../logic-theme";
import { useDesktopAmbientActive } from "./motion";
import { DesktopSplash } from "./DesktopSplash";
import { FirstRunOnboarding } from "./FirstRunOnboarding";
import { DesktopLogin } from "./DesktopLogin";
import { LightPondRipple } from "./LightPondRipple";
import { WorkspaceMorphTransition } from "./WorkspaceMorphTransition";
import {
  markDesktopOnboarded,
  readDesktopOnboarded,
  useDesktopEventBridge,
  useDesktopOAuthDeepLink,
} from "./useDesktopShell";

type Stage = "splash" | "onboarding" | "login" | "morph" | "workspace";

export function DesktopGate({
  initiallyAuthenticated,
  initialAppOnboarded = false,
}: {
  initiallyAuthenticated: boolean;
  initialAppOnboarded?: boolean;
}) {
  const router = useRouter();
  const { mode, resolved, setMode } = useLogicTheme("light");
  useSyncDocumentTheme(resolved);
  const ambientActive = useDesktopAmbientActive();
  const [stage, setStage] = useState<Stage>("splash");
  const [welcomeName, setWelcomeName] = useState<string | null>(null);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [fastTrack] = useState(() => initiallyAuthenticated && (initialAppOnboarded || readDesktopOnboarded()));
  const oauthStateRef = useRef<string | null>(null);

  useDesktopEventBridge({
    onNavigate: (href) => router.push(href),
    onTrayAction: (action) => {
      if (action === "new_chat") router.push("/logic/new");
      else if (action === "check_updates") router.push("/settings/about");
      else if (action === "toggle_dnd") router.push("/settings/notifications");
    },
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncOnline = () => setOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  const handleAuthSuccess = useCallback((displayName: string) => {
    oauthStateRef.current = null;
    setOauthError(null);
    markDesktopOnboarded(true);
    setWelcomeName(displayName);
    setStage("morph");
  }, []);

  useDesktopOAuthDeepLink(handleAuthSuccess, {
    expectedStateRef: oauthStateRef,
    onError: (msg) => setOauthError(msg),
  });

  const advanceFromSplash = useCallback(() => {
    const replay =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("replay_welcome") === "1";
    const onboarded = !replay && (initialAppOnboarded || readDesktopOnboarded());
    // Signed-in returning app users never see Onboarding Slides again (only quick launch -> workspace).
    const nextStage: Stage = initiallyAuthenticated
      ? onboarded
        ? "workspace"
        : "onboarding"
      : onboarded
        ? "login"
        : "onboarding";
    setStage((prev) => (prev === "splash" ? nextStage : prev));
  }, [initiallyAuthenticated, initialAppOnboarded]);

  useEffect(() => {
    if (stage !== "splash") return;
    const timer = setTimeout(advanceFromSplash, 10_000);
    return () => clearTimeout(timer);
  }, [advanceFromSplash, stage]);

  if (stage === "workspace") {
    return <LogicApp desktopShell />;
  }

  return (
    <div
      data-logic-theme={resolved}
      data-desktop-ambient={ambientActive ? "running" : "paused"}
      className={`lit-desktop-stage ${resolved === "dark" ? "dark" : ""} relative h-dvh w-screen overflow-hidden overscroll-none text-[var(--lit-ink,#121826)]`}
    >
      {offline ? (
        <div role="status" className="fixed inset-x-4 top-3 z-[200] mx-auto max-w-md rounded-2xl border border-amber-300 bg-amber-50/95 px-4 py-2.5 text-center text-xs font-semibold text-amber-900 shadow-lg backdrop-blur-md">
          You are offline. Reconnecting automatically when your network returns…
        </div>
      ) : null}
      {/* Calm Light Pond Ripple + luminous ambient orbs paused automatically on window blur or reduced-motion */}
      <LightPondRipple active={ambientActive} theme={resolved} />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="lit-ambient-orb absolute -left-32 -top-32 h-[520px] w-[520px] rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, var(--lit-lg-ambient-a), transparent 70%)" }}
        />
        <div
          className="lit-ambient-orb absolute -bottom-32 -right-32 h-[480px] w-[480px] rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, var(--lit-lg-ambient-b), transparent 70%)" }}
        />
      </div>

      <AnimatePresence mode="wait">
        {stage === "splash" && (
          <DesktopSplash key="splash" fastTrack={fastTrack} onContinue={advanceFromSplash} />
        )}

        {stage === "onboarding" && (
          <FirstRunOnboarding
            key="onboarding"
            themeMode={mode}
            resolvedTheme={resolved}
            onThemeChange={setMode}
            onComplete={() => {
              markDesktopOnboarded(true);
              setStage(initiallyAuthenticated ? "workspace" : "login");
            }}
          />
        )}

        {stage === "login" && (
          <DesktopLogin
            key="login"
            variant="desktop"
            resolvedTheme={resolved}
            onToggleTheme={setMode}
            welcomeName={welcomeName}
            oauthStateRef={oauthStateRef}
            externalError={oauthError}
            onClearExternalError={() => setOauthError(null)}
            onSignedIn={handleAuthSuccess}
          />
        )}

        {stage === "morph" && (
          <WorkspaceMorphTransition
            key="morph"
            displayName={welcomeName || ""}
            onFinished={() => {
              router.refresh();
              setStage("workspace");
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
