"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import LogicApp from "@/features/logic-ai/LogicApp";
import { useLogicTheme } from "@/features/logic-ai/logic-theme";
import { SPRING_FLUID } from "@/lib/sensory/motionTokens";
import { DesktopSplash } from "@/features/logic-ai/desktop/DesktopSplash";
import { FirstRunOnboarding } from "@/features/logic-ai/desktop/FirstRunOnboarding";
import { DesktopLogin } from "@/features/logic-ai/desktop/DesktopLogin";
import { WorkspaceMorphTransition } from "@/features/logic-ai/desktop/WorkspaceMorphTransition";
import {
  markMobileOnboarded,
  readMobileOnboarded,
  useDesktopOAuthDeepLink,
} from "@/features/logic-ai/desktop/useDesktopShell";

type MobileStage = "boot" | "splash" | "onboarding" | "login" | "morph" | "workspace";

/**
 * Coordinates Mobile, Tablet & PWA ("Add to Home Screen") Opening Animation ->
 * Full-Screen 5-Slide Swipe Onboarding -> Mobile Liquid Glass Login ->
 * 3-Beat Workspace Morph cleanly on first visit or `?replay_welcome=1`.
 */
export function MobileWelcomeGate({
  initiallyAuthenticated,
  initialConversationId = null,
}: {
  initiallyAuthenticated: boolean;
  initialConversationId?: string | null;
}) {
  const router = useRouter();
  const { mode, resolved, setMode } = useLogicTheme("light");
  const [stage, setStage] = useState<MobileStage>("boot");
  const [welcomeName, setWelcomeName] = useState<string>("");
  const [oauthError, setOauthError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window.innerWidth;
    const sp = new URLSearchParams(window.location.search);
    const replay = sp.get("replay_welcome") === "1";
    const isStandalonePwa =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone) ||
      sp.get("source") === "home-screen" ||
      sp.get("source") === "ios-app" ||
      sp.get("source") === "ios-profile" ||
      sp.get("mobile_app") === "1";
    const isMobileOrTab = w < 1024 || isStandalonePwa;

    queueMicrotask(() => {
      if (!isMobileOrTab && !replay) {
        setStage(initiallyAuthenticated ? "workspace" : "login");
        return;
      }

      if (replay) {
        markMobileOnboarded(false);
        setStage("splash");
        return;
      }

      if (!initiallyAuthenticated) {
        setStage("login");
        return;
      }

      const onboarded = readMobileOnboarded();
      if (onboarded) {
        setStage("workspace");
        return;
      }

      setStage("splash");
    });
  }, [initiallyAuthenticated]);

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
      if (readMobileOnboarded()) {
        setStage("morph");
      } else {
        setStage("splash");
      }
    },
    [],
  );

  useDesktopOAuthDeepLink(handleSignedIn, {
    onError: (m) => setOauthError(m),
  });

  if (stage === "boot") {
    return (
      <div
        data-logic-theme={resolved}
        className="flex h-dvh w-screen items-center justify-center bg-[var(--lit-white,#FFFFFF)]"
      />
    );
  }

  return (
    <div
      data-logic-theme={resolved}
      className={`lit-desktop-stage relative text-[var(--lit-ink,#121826)] ${
        stage === "workspace" ? "min-h-dvh w-full overflow-x-hidden" : "h-dvh w-screen overflow-hidden overscroll-none"
      }`}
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

        {stage === "workspace" && (
          <motion.div
            key="mobile-workspace"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_FLUID}
            className="min-h-dvh w-full"
          >
            <LogicApp initialConversationId={initialConversationId} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
