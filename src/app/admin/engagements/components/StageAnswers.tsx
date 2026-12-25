/** What the client really sent for a step. Nothing is added when an answer is missing. */
const HIDDEN = new Set(["published", "signedAgreement", "last_action", "last_audit_hash", "last_updated_at", "customProposal", "commercialItems", "tickets", "ticket"]);
const label = (key: string) => key.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase()).replace(/ ([A-Z])(?=[a-z])/g, (m) => m.toLowerCase());

function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    return value.map((v) => {
      if (v && typeof v === "object") {
        const o = v as Record<string, unknown>;
        if ("selected" in o) return o.selected ? String(o.name ?? "") : "";
        return [o.crNumber, o.title ?? o.name ?? o.subject, o.status].filter(Boolean).join(" · ");
      }
      return String(v);
    }).filter(Boolean).join("\n");
  }
  if (typeof value === "object") return Object.entries(value).map(([k, v]) => `${label(k)}: ${show(v)}`).filter((l) => !l.endsWith(": ")).join("\n");
  const text = String(value);
  return /^\d{4}-\d{2}-\d{2}T/.test(text) ? `${new Date(text).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })} IST` : text;
}

export function StageAnswers({ snapshot }: { snapshot: Record<string, unknown> }) {
  const rows = Object.entries(snapshot).filter(([k]) => !HIDDEN.has(k)).map(([k, v]) => [label(k), show(v)] as const).filter(([, v]) => v);
  if (!rows.length) return <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">The client has not sent anything for this step yet.</p>;
  return (
    <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 text-sm sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="min-w-0 bg-white p-3"><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-0.5 whitespace-pre-line break-words font-medium text-slate-900">{v}</dd></div>
      ))}
    </dl>
  );
}
