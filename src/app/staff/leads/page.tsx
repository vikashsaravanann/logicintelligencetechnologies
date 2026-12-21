import { requireStaffCapability } from "@/lib/auth/staff-portal";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatIST } from "@/lib/format/datetime";

export const dynamic = "force-dynamic";

type Lead = {
  id: string;
  name: string | null;
  masked_email: string | null;
  masked_phone: string | null;
  company: string | null;
  project_type: string | null;
  service_interest: string | null;
  source: string | null;
  pipeline_stage: string | null;
  follow_up_status: string | null;
  created_at: string;
};

export default async function StaffLeadsPage() {
  await requireStaffCapability("leads.read", "/staff/leads");
  // Masked view only: staff never see raw email, phone or message text.
  const { data, error } = await supabaseAdmin
    .from("v_staff_safe_leads")
    .select("id,name,masked_email,masked_phone,company,project_type,service_interest,source,pipeline_stage,follow_up_status,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const leads = (data || []) as Lead[];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Leads</h1>
        <p className="mt-1 text-sm text-slate-600">The latest 100 enquiries. Contact details are masked; the Super Admin handles pricing and payment.</p>
      </div>
      {error ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Leads could not be loaded right now. Please try again shortly.</div>
      ) : leads.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No enquiries yet.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Interested in</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map((l) => (
                <tr key={l.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatIST(l.created_at)}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {l.name || "—"}
                    {l.company ? <div className="text-xs font-normal text-slate-500">{l.company}</div> : null}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{l.masked_email || "—"}</div>
                    {l.masked_phone ? <div className="text-xs">{l.masked_phone}</div> : null}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{l.service_interest || l.project_type || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{l.source || "Website"}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">{l.pipeline_stage || l.follow_up_status || "New"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
