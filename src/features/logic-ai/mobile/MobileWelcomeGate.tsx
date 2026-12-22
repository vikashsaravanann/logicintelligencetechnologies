"use client";

import { trackListener } from "@/lib/native/capacitor-listener";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import LogicApp from "@/features/logic-ai/LogicApp";
import { useLogicTheme, useSyncDocumentTheme } from "@/features/logic-ai/logic-theme";
import { DesktopSplash } from "@/features/logic-ai/desktop/DesktopSplash";
import { FirstRunOnboarding } from "@/features/logic-ai/desktop/FirstRunOnboarding";
import { DesktopLogin } from "@/features/logic-ai/desktop/DesktopLogin";
import { WorkspaceMorphTransition } from "@/features/logic-ai/desktop/WorkspaceMorphTransition";
import {
  isInstalledAppRuntime,
  markMobileOnboarded,
  readMobileOnboarded,
  useDesktopOAuthDeepLink,
} from "@/features/logic-ai/desktop/useDesktopShell";

type MobileStage = "splash" | "onboarding" | "login" | "morph" | "workspace";

/**
 * Coordinates Mobile App / Standalone Home-Screen App launch flow cleanly.
 * Strictly bypassed on normal public web browsers (goes straight to <LogicApp />
 * with zero opening animation, zero onboarding slides, and zero transform wrapper).
 */
export function MobileWelcomeGate({
  initiallyAuthenticated,
  initialAppOnboarded = false,
  initialConversationId = null,
}: {
  initiallyAuthenticated: boolean;
  initialAppOnboarded?: boolean;
  initialConversationId?: string | null;
}) {
  const router = useRouter();
  const { mode, resolved, setMode } = useLogicTheme("light");
  useSyncDocumentTheme(resolved);

  const [stage, setStage] = useState<MobileStage>(() =>
    initiallyAuthenticated ? "workspace" : "login",
  );
  const [welcomeName, setWelcomeName] = useState<string>("");
  const [oauthError, setOauthError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const inInstalledApp = isInstalledAppRuntime();
    if (!inInstalledApp) {
      // Strictly NO opening animation or onboarding on regular web browsers
      setStage(initiallyAuthenticated ? "workspace" : "login");
      return;
    }

    const sp = new URLSearchParams(window.location.search);
    const replay = sp.get("replay_welcome") === "1";

    queueMicrotask(() => {
      if (replay) {
        markMobileOnboarded(false);
        setStage("splash");
        return;
      }

      if (!initiallyAuthenticated) {
        setStage("login");
        return;
      }

      const onboarded = initialAppOnboarded || readMobileOnboarded();
      if (onboarded) {
        // Persist local flag if synced from Supabase and enter workspace cleanly without onboarding slides
        if (!readMobileOnboarded()) markMobileOnboarded(true);
        setStage("workspace");
        return;
      }

      setStage("splash");
    });
  }, [initiallyAuthenticated, initialAppOnboarded]);

  const advanceFromSplash = useCallback(() => {
    setStage((prev) => (prev === "splash" ? "onboarding" : prev));
  }, []);

  useEffect(() => {
    if (stage !== "splash") return;
    const timer = setTimeout(advanceFromSplash, 10_000);
    return () => clearTimeout(timer);
  }, [advanceFromSplash, stage]);

  const handleSignedIn = useCallback(
    (name: string) => {
      setOauthError(null);
      setWelcomeName(name);
      if (!isInstalledAppRuntime()) {
        setStage("workspace");
        return;
      }
      if (initialAppOnboarded || readMobileOnboarded()) {
        setStage("morph");
      } else {
        setStage("splash");
      }
    },
    [initialAppOnboarded],
  );

  useDesktopOAuthDeepLink(handleSignedIn, {
    onError: (m) => setOauthError(m),
  });

  // Android hardware Back button handler inside Capacitor native app
  useEffect(() => {
    if (typeof window === "undefined") return;
    const cap = (
      window as unknown as {
        Capacitor?: {
          isNativePlatform?: () => boolean;
          Plugins?: {
            App?: {
              addListener?: (
                ev: "backButton",
                cb: (d: { canGoBack?: boolean }) => void,
              ) => unknown;
              exitApp?: () => Promise<void>;
            };
          };
        };
      }
    ).Capacitor;
    if (!cap?.isNativePlatform?.() || !cap.Plugins?.App?.addListener) return;
    let disposed = false;
    let removeFn: (() => void) | null = null;
    const result = cap.Plugins.App.addListener("backButton", ({ canGoBack }) => {
      const openDialog = document.querySelector('[role="dialog"] button[aria-label*="Close"]');
      if (openDialog instanceof HTMLElement) {
        openDialog.click();
        return;
      }
      if (canGoBack && window.history.length > 1) {
        window.history.back();
        return;
      }
      void Promise.resolve(cap.Plugins?.App?.exitApp?.()).catch(() => undefined);
    });
    trackListener(result, () => disposed, (remove) => { removeFn = remove; });
    return () => {
      disposed = true;
      removeFn?.();
    };
  }, []);

  if (stage === "workspace") {
    // Unwrapped direct workspace mount guarantees zero CSS transform interference on iOS position:fixed & keyboard
    return <LogicApp initialConversationId={initialConversationId} />;
  }

  return (
    <div
      data-logic-theme={resolved}
      className={`lit-desktop-stage ${resolved === "dark" ? "dark" : ""} relative h-dvh w-screen overflow-hidden overscroll-none text-[var(--lit-ink,#121826)]`}
    >
      <AnimatePresence mode="wait">
        {stage === "splash" && (
          <DesktopSplash key="mobile-splash" onContinue={advanceFromSplash} />
        )}

        {stage === "onboarding" && (
          <FirstRunOnboarding
            key="mobile-onboarding"
            modeTarget="mobile"
            themeMode={mode}
            resolvedTheme={resolved}
            onThemeChange={setMode}
            onComplete={() => {
              markMobileOnboarded(true);
              router.refresh();
              setStage("morph");
            }}
          />
        )}

        {stage === "login" && (
          <DesktopLogin
            key="mobile-login"
            variant="mobile"
            resolvedTheme={resolved}
            onToggleTheme={setMode}
            externalError={oauthError}
            onClearExternalError={() => setOauthError(null)}
            onSignedIn={handleSignedIn}
          />
        )}

        {stage === "morph" && (
          <WorkspaceMorphTransition
            key="mobile-morph"
            displayName={welcomeName}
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
