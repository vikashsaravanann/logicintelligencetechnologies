import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { dailyLimitFor, db, getSignedInUser } from "@/lib/logic/server";
import PlansClient from "./plans-client";

export const metadata: Metadata = { title: "Plans" };

/** Logic Super Intelligence plans: the included plan, Plus, Pro, Max and Enterprise. */
export default async function PlansPage() {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=%2Flogic%2Fplans");
  const [quota, { data: profile }] = await Promise.all([
    dailyLimitFor(user),
    db.from("profiles").select("full_name, phone_number, company_name").eq("id", user.id).maybeSingle(),
  ]);
  return (
    <PlansClient
      current={{ planId: quota.planId, limit: quota.limit, until: quota.until }}
      prefill={{
        name: profile?.full_name || (user.user_metadata?.full_name as string | undefined) || "",
        email: user.email ?? "",
        phone: profile?.phone_number ?? "",
        company: profile?.company_name ?? "",
      }}
    />
  );
}
