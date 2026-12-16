import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db, getSignedInUser, usageLimitsFor } from "@/lib/logic/server";
import { SettingsThemeShell } from "@/app/(portal)/settings/components/settings-theme-shell";
import type { LogicThemeMode } from "@/features/logic-ai/logic-theme";
import PlansClient from "./plans-client";

export const metadata: Metadata = { title: "Plans" };

/** Logic Super Intelligence plans: your account, Plus, Pro, Max and Enterprise. */
export default async function PlansPage() {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=%2Flogic%2Fplans");
  const [quota, { data: profile }, { data: settingsRow }] = await Promise.all([
    usageLimitsFor(user),
    db.from("profiles").select("full_name, phone_number, company_name").eq("id", user.id).maybeSingle(),
    db.from("user_settings").select("prefs").eq("user_id", user.id).maybeSingle(),
  ]);
  const theme = ((settingsRow as { prefs?: { theme?: LogicThemeMode } } | null)?.prefs?.theme ?? "system") as LogicThemeMode;
  return (
    <SettingsThemeShell initialTheme={theme} className="min-h-dvh">
      <PlansClient
        current={{ planId: quota.planId, planName: quota.planName, until: quota.until, sessionHours: quota.limits.sessionHours }}
        prefill={{
          name: profile?.full_name || (user.user_metadata?.full_name as string | undefined) || "",
          email: user.email ?? "",
          phone: profile?.phone_number ?? "",
          company: profile?.company_name ?? "",
        }}
      />
    </SettingsThemeShell>
  );
}
