import { cookies } from "next/headers";
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { redirect } from "next/navigation";
import BackButton from "@/components/navigation/back-button";
import { env } from "@/config/env";
import { getUserPortalData } from "./actions/portal";
import { PortalTabs } from "./components/portal-tabs";
import { Building2, Mail, Phone } from "lucide-react";
import { COMPANY } from "@/config/company";
import { AvatarUploader } from "./components/avatar-uploader";

export const dynamic = "force-dynamic";

const TABS = ["profile", "projects", "billing", "support", "onboarding"] as const;
type TabId = (typeof TABS)[number];

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const requestedTab = (await searchParams).tab;
  const initialTab: TabId = (TABS as readonly string[]).includes(requestedTab ?? "") ? (requestedTab as TabId) : "profile";
  const cookieStore = await cookies();
  const supabase = createServerComponentClient(
    { cookies: () => cookieStore as any },
    {
      supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
      supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    }
  );

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .maybeSingle();

  const loaded = await getUserPortalData();
  const portalData = {
    payments: loaded?.payments ?? [],
    bookings: loaded?.bookings ?? [],
    invoices: loaded?.invoices ?? [],
    supportTickets: loaded?.supportTickets ?? [],
    projects: loaded?.projects ?? [],
    engagements: loaded?.engagements ?? [],
    quotations: loaded?.quotations ?? [],
    onboarding: loaded?.onboarding ?? [],
  };

  const user = session.user;
  const avatarUrl = user.user_metadata?.avatar_url as string | undefined;
  const fullName = profile?.full_name || user.user_metadata?.full_name || "";

  const profileDetails = {
    fullName,
    email: user.email || "",
    companyName: profile?.company_name || "",
    phoneNumber: profile?.phone_number || "",
  };

  const initial = (fullName?.charAt(0) || user.email?.charAt(0) || "U").toUpperCase();

  const openTickets = portalData.supportTickets.filter((t: { status?: string | null }) => !/(resolved|closed)/i.test(t.status ?? "")).length;
  const stats = [
    { k: "Projects", v: String(portalData.engagements.length + portalData.projects.length), tab: "projects" },
    { k: "Payments", v: String(portalData.payments.length + portalData.invoices.length), tab: "billing" },
    { k: "Open tickets", v: String(openTickets), tab: "support" },
    { k: "Onboarding", v: portalData.onboarding.length ? "Done" : "Pending", tab: "onboarding" },
  ];

  return (
    <div className="min-h-screen bg-white text-[var(--lit-ink,#121826)] relative py-10 sm:py-16">
      {/* Subtle decorative background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full bg-gradient-to-b from-teal-500/5 to-transparent blur-[100px]" />
        <div
          className="absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(11,37,69,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(11,37,69,0.03) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <BackButton fallbackHref="/" label="Back to Home" inline />
        </div>


        <section className="mb-6 rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 shadow-xs sm:p-9">
          <div className="flex flex-col items-center gap-4 text-center">
            <AvatarUploader
              customUrl={(profile?.avatar_url as string | null | undefined) ?? null}
              providerUrl={avatarUrl ?? null}
              initial={initial}
              name={fullName}
            />
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--lit-light-blue,#E7F3FF)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--lit-blue,#1565C0)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--lit-teal,#1FA9A2)]" />
              {COMPANY.displayName} · Client Account
            </span>
            <h1 className="break-words text-2xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-3xl lg:text-4xl">
              {fullName || "Your account"}
            </h1>
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-[var(--lit-text-muted,#52677C)]">
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-3 py-1">
                <Mail className="h-4 w-4 shrink-0 text-[var(--lit-teal,#1FA9A2)]" />
                <span className="truncate">{user.email}</span>
              </span>
              {profileDetails.companyName ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-3 py-1">
                  <Building2 className="h-4 w-4 text-[var(--lit-teal,#1FA9A2)]" />
                  {profileDetails.companyName}
                </span>
              ) : null}
              {profileDetails.phoneNumber ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-3 py-1">
                  <Phone className="h-4 w-4 text-[var(--lit-teal,#1FA9A2)]" />
                  {profileDetails.phoneNumber}
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 border-t border-[var(--lit-border-light,#DFE7EF)] pt-6 sm:grid-cols-4 sm:gap-4">
            {stats.map((s) => (
              <a
                key={s.k}
                href={`/profile?tab=${s.tab}`}
                className="flex flex-col items-center justify-center rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-4 py-4 text-center transition-colors hover:border-[var(--lit-blue,#1565C0)]"
              >
                <p className="font-mono text-2xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)]">{s.v}</p>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">{s.k}</p>
              </a>
            ))}
          </div>
        </section>

        <PortalTabs key={initialTab} portalData={portalData} profileDetails={profileDetails} initialTab={initialTab} />
      </div>
    </div>
  );
}
