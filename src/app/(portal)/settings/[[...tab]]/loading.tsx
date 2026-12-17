import { Loader2 } from "lucide-react";

/** Centered Settings frame loader matching the desktop popup dimensions without blanking the viewport. */
export default function SettingsPageLoading() {
  return (
    <main className="flex min-h-dvh items-stretch justify-center bg-[var(--lit-cloud,#EEF3F8)] text-[var(--lit-ink,#121826)] sm:items-center sm:p-6">
      <div
        role="status"
        aria-label="Loading Settings"
        className="flex h-dvh w-full items-center justify-center bg-[var(--lit-white,#FFFFFF)] shadow-xl sm:h-[min(820px,92dvh)] sm:max-w-[1040px] sm:rounded-2xl 2xl:max-w-[1180px]"
      >
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-[#1565C0]" />
          <p className="text-xs font-medium text-[var(--lit-text-muted,#52677C)]">Opening Settings…</p>
        </div>
      </div>
    </main>
  );
}
