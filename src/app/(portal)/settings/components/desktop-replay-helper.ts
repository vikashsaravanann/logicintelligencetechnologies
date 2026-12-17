import { isInstalledAppRuntime } from "@/features/logic-ai/desktop/useDesktopShell";

export function clearDesktopOnboardedForReplay(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("logic_desktop_onboarded_v2");
    localStorage.removeItem("logic_desktop_onboarded_v1");
  } catch {
    /* ignore */
  }
}

export function clearMobileOnboardedForReplay(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("logic_mobile_onboarded_v1");
  } catch {
    /* ignore */
  }
}

export function isDesktopReplayViewport(): boolean {
  if (typeof window === "undefined") return true;
  return window.innerWidth >= 1024;
}

export function replayWelcomeForViewport(): void {
  if (typeof window === "undefined") return;
  // Strictly allow welcome/onboarding replay inside installed apps only; web browsers route to /downloads.
  if (!isInstalledAppRuntime()) {
    window.location.href = "/downloads";
    return;
  }
  if (isDesktopReplayViewport()) {
    clearDesktopOnboardedForReplay();
    window.location.href = "/logic?desktop=1";
  } else {
    clearMobileOnboardedForReplay();
    window.location.href = "/logic/new?replay_welcome=1";
  }
}
