import { requireStaffCapability } from "@/lib/auth/staff-portal";
import { getGscSiteProperties, resolveGscCredentials } from "@/lib/seo/gsc-client";
import { formatIST } from "@/lib/format/datetime";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { text: string; cls: string }> = {
  VERIFIED: { text: "Verified", cls: "bg-emerald-50 text-emerald-800" },
  PENDING_VERIFICATION: { text: "Pending verification", cls: "bg-amber-50 text-amber-900" },
  UNCONFIGURED: { text: "Not connected", cls: "bg-slate-100 text-slate-700" },
  BLOCKED: { text: "Blocked", cls: "bg-rose-50 text-rose-800" },
};

export default async function StaffSeoPage() {
  await requireStaffCapability("seo.read", "/staff/seo");
  const creds = await resolveGscCredentials();
  const sites = await getGscSiteProperties();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">SEO &amp; Search</h1>
        <p className="mt-1 text-sm text-slate-600">How Google sees each LIT website. Read-only; changes go through the Super Admin.</p>
      </div>
      {!creds.configured ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          Google Search Console is not connected yet, so index and click data are not shown. The site list below is still accurate.
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {sites.map((s) => {
          const st = STATUS[s.status] ?? STATUS.UNCONFIGURED;
          return (
            <div key={s.siteCode} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-slate-900">{s.name}</p>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${st.cls}`}>{st.text}</span>
              </div>
              <p className="break-all text-sm text-slate-600">{s.siteUrl}</p>
              <p className="break-all text-xs text-slate-500">Sitemap: {s.sitemapUrl}</p>
              <p className="text-xs text-slate-500">{s.lastVerifiedAt ? `Last checked ${formatIST(s.lastVerifiedAt)}` : "Not checked yet"}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
