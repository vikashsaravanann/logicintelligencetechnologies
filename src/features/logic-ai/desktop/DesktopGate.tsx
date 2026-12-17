"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import LogicApp from "@/features/logic-ai/LogicApp";
import { useLogicTheme } from "../logic-theme";
import { SPRING_GENTLE, useDesktopAmbientActive } from "./motion";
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
}: {
  initiallyAuthenticated: boolean;
}) {
  const router = useRouter();
  const { mode, resolved, setMode } = useLogicTheme("light");
  const ambientActive = useDesktopAmbientActive();
  const [stage, setStage] = useState<Stage>("splash");
  const [welcomeName, setWelcomeName] = useState<string | null>(null);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [fastTrack] = useState(() => initiallyAuthenticated && readDesktopOnboarded());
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
    const onboarded = !replay && readDesktopOnboarded();
    // Unauthenticated users always flow Splash -> 5-Slide Showcase -> Login Card;
    // signed-in users go straight to Workspace once v2 onboarding has been completed.
    const nextStage: Stage = initiallyAuthenticated
      ? onboarded
        ? "workspace"
        : "onboarding"
      : "onboarding";
    setStage((prev) => (prev === "splash" ? nextStage : prev));
  }, [initiallyAuthenticated]);

  useEffect(() => {
    if (stage !== "splash") return;
    const timer = setTimeout(advanceFromSplash, 10_000);
    return () => clearTimeout(timer);
  }, [advanceFromSplash, stage]);

  return (
    <div
      data-logic-theme={resolved}
      data-desktop-ambient={ambientActive ? "running" : "paused"}
      className={`lit-desktop-stage relative text-[var(--lit-ink,#121826)] ${
        stage === "workspace" ? "min-h-dvh w-full overflow-x-hidden" : "h-dvh w-screen overflow-hidden overscroll-none"
      }`}
    >
      {offline ? (
        <div role="status" className="fixed inset-x-4 top-3 z-[200] mx-auto max-w-md rounded-2xl border border-amber-300 bg-amber-50/95 px-4 py-2.5 text-center text-xs font-semibold text-amber-900 shadow-lg backdrop-blur-md">
          You are offline. Reconnecting automatically when your network returns…
        </div>
      ) : null}
      {/* Calm Light Pond Ripple + luminous ambient orbs paused automatically on window blur or reduced-motion */}
      {stage !== "workspace" && (
        <>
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
        </>
      )}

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
            onComplete={() => setStage(initiallyAuthenticated ? "workspace" : "login")}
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

        {stage === "workspace" && (
          <motion.div
            key="workspace"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_GENTLE}
            className="min-h-screen w-full"
          >
            <LogicApp desktopShell />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
