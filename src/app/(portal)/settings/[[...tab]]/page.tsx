import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSignedInUser } from "@/lib/logic/server";
import { SettingsView, type SettingsUser } from "../settings-view";
import { SETTINGS_TABS, isSettingsTab, resolveTab } from "../settings-tabs";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ tab?: string[] }> }): Promise<Metadata> {
  const id = (await params).tab?.[0] ?? "account";
  const tab = SETTINGS_TABS.find((t) => t.id === resolveTab(id));
  return { title: tab ? `${tab.label} · Settings` : "Settings", robots: { index: false, follow: false } };
}

/** Direct visits (a link in an email, a refresh) show the same window centred on the page. */
export default async function SettingsPage({ params }: { params: Promise<{ tab?: string[] }> }) {
  const parts = (await params).tab ?? [];
  const active = parts[0] ?? "account";
  if (parts.length > 1 || !isSettingsTab(active)) notFound();
  const user = await getSignedInUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/settings/${active}`)}`);

  return (
    <main id="main-content" className="flex min-h-dvh items-stretch justify-center bg-[var(--lit-cloud,#EEF3F8)] sm:items-center sm:p-6">
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-white shadow-xl sm:h-[min(820px,92dvh)] sm:max-w-[1040px] sm:rounded-2xl 2xl:max-w-[1180px]">
        <SettingsView active={active} user={user as unknown as SettingsUser} inModal={false} showList={parts.length === 0} />
      </div>
    </main>
  );
}
