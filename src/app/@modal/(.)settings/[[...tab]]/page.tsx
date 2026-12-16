import { notFound, redirect } from "next/navigation";
import { getSignedInUser, db } from "@/lib/logic/server";
import { SettingsView, type SettingsUser } from "@/app/(portal)/settings/settings-view";
import { SettingsModal } from "@/app/(portal)/settings/components/settings-modal";
import { isSettingsTab } from "@/app/(portal)/settings/settings-tabs";
import type { LogicThemeMode } from "@/features/logic-ai/logic-theme";

export const dynamic = "force-dynamic";

/** Opening Settings from inside the site shows it as a pop-up over the current page. */
export default async function SettingsPopup({ params }: { params: Promise<{ tab?: string[] }> }) {
  const parts = (await params).tab ?? [];
  const active = parts[0] ?? "account";
  if (parts.length > 1 || !isSettingsTab(active)) notFound();
  const user = await getSignedInUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/settings/${active}`)}`);
  const { data } = await db.from("user_settings").select("prefs").eq("user_id", user.id).maybeSingle();
  const theme = ((data as { prefs?: { theme?: LogicThemeMode } } | null)?.prefs?.theme ?? "system") as LogicThemeMode;

  return (
    <SettingsModal initialTheme={theme}>
      <SettingsView active={active} user={user as unknown as SettingsUser} inModal showList={parts.length === 0} />
    </SettingsModal>
  );
}
