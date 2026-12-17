import { Loader2 } from "lucide-react";

/**
 * Keeps the initial Settings popup load strictly inside the centered dialog container on Laptop/Desktop/TV
 * (full height only on mobile), never replacing the whole viewport with a full-screen loader.
 */
export default function SettingsPopupLoading() {
  return (
    <div className="fixed inset-0 z-[120] flex items-stretch justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-[#0B2545]/45 backdrop-blur-[2px]" />
      <div
        role="status"
        aria-label="Loading Settings"
        className="relative flex h-dvh w-full items-center justify-center bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-ink,#121826)] shadow-2xl sm:h-[min(820px,92dvh)] sm:max-w-[1040px] sm:rounded-2xl 2xl:max-w-[1180px]"
      >
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-[#1565C0]" />
          <p className="text-xs font-medium text-[var(--lit-text-muted,#52677C)]">Opening Settings…</p>
        </div>
      </div>
    </div>
  );
}
