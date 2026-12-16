"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import LogicApp from "@/features/logic-ai/LogicApp";
import { useLogicTheme } from "../logic-theme";
import { SPRING_GENTLE, useDesktopAmbientActive } from "./motion";
import { DesktopSplash } from "./DesktopSplash";
import { FirstRunOnboarding } from "./FirstRunOnboarding";
import { DesktopLogin } from "./DesktopLogin";
import { readDesktopOnboarded, useDesktopOAuthDeepLink } from "./useDesktopShell";

type Stage = "splash" | "onboarding" | "login" | "workspace";

export function DesktopGate({
  initiallyAuthenticated,
}: {
  initiallyAuthenticated: boolean;
}) {
  const router = useRouter();
  const { mode, resolved, setMode } = useLogicTheme("system");
  const ambientActive = useDesktopAmbientActive();
  const [stage, setStage] = useState<Stage>("splash");
  const [welcomeName, setWelcomeName] = useState<string | null>(null);
  const [fastTrack] = useState(() => initiallyAuthenticated && readDesktopOnboarded());

  const handleAuthSuccess = useCallback(
    (displayName: string) => {
      setWelcomeName(displayName);
      setTimeout(() => {
        router.refresh();
        setStage("workspace");
      }, 650);
    },
    [router],
  );

  useDesktopOAuthDeepLink(handleAuthSuccess);

  useEffect(() => {
    const onboarded = readDesktopOnboarded();
    const delayMs = fastTrack ? 480 : 1150;
    const timer = setTimeout(() => {
      if (initiallyAuthenticated) {
        setStage(onboarded ? "workspace" : "onboarding");
      } else {
        setStage(onboarded ? "login" : "onboarding");
      }
    }, delayMs);
    return () => clearTimeout(timer);
  }, [fastTrack, initiallyAuthenticated]);

  return (
    <div
      data-logic-theme={resolved}
      data-desktop-ambient={ambientActive ? "running" : "paused"}
      className="lit-desktop-stage relative min-h-screen w-full overflow-hidden text-[var(--lit-ink,#121826)]"
    >
      {/* Calm luminous ambient gradient paused automatically on window blur or reduced-motion */}
      {stage !== "workspace" && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div
            className="lit-ambient-orb absolute -left-32 -top-32 h-[520px] w-[520px] rounded-full blur-3xl"
            style={{ background: "radial-gradient(circle, var(--lit-lg-ambient-a), transparent 70%)" }}
          />
          <div
            className="lit-ambient-orb absolute -bottom-32 -right-32 h-[480px] w-[480px] rounded-full blur-3xl"
            style={{ background: "radial-gradient(circle, var(--lit-lg-ambient-b), transparent 70%)" }}
          />
        </div>
      )}

      <AnimatePresence mode="wait">
        {stage === "splash" && <DesktopSplash key="splash" fastTrack={fastTrack} />}

        {stage === "onboarding" && (
          <FirstRunOnboarding
            key="onboarding"
            themeMode={mode}
            onThemeChange={setMode}
            onComplete={() => setStage(initiallyAuthenticated ? "workspace" : "login")}
          />
        )}

        {stage === "login" && (
          <DesktopLogin key="login" welcomeName={welcomeName} onSignedIn={handleAuthSuccess} />
        )}

        {stage === "workspace" && (
          <motion.div
            key="workspace"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_GENTLE}
            className="min-h-screen w-full"
          >
            <LogicApp />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
