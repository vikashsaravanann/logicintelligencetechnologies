export function clearDesktopOnboardedForReplay(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("logic_desktop_onboarded_v1");
  } catch {
    /* ignore */
  }
}
