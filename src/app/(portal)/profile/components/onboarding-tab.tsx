"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardList, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { submitOnboardingForm } from "../actions/portal";
import { Section, StatusPill, fmtDate, primaryBtn } from "./shared";

type Submission = { id: string; status: string | null; answers_json: Record<string, unknown> | null; created_at: string };

const FIELDS = [
  { name: "projectGoals", label: "What should this project achieve?", placeholder: "e.g. Take bookings online and cut phone enquiries", rows: 3 },
  { name: "targetAudience", label: "Who will use it?", placeholder: "e.g. Patients in Coimbatore, B2B buyers, students", rows: 2 },
  { name: "brandColors", label: "Brand colours or guidelines", placeholder: "e.g. Navy and teal, or a link to your brand guide", rows: 1 },
  { name: "competitors", label: "Websites or apps you like", placeholder: "Links to competitors or references", rows: 2 },
  { name: "additionalInfo", label: "Integrations or anything else", placeholder: "e.g. WhatsApp, Cashfree payments, Google login, existing CRM", rows: 3 },
] as const;

const input =
  "w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-4 py-3 text-sm text-[var(--lit-ink,#121826)] outline-none transition focus:border-[var(--lit-teal,#1FA9A2)] focus:bg-white resize-none";

export function OnboardingTab({ onboarding }: { onboarding: Submission[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(onboarding.length === 0);
  const latest = onboarding[0];

  const submit = async (formData: FormData) => {
    setBusy(true);
    const answers = Object.fromEntries(FIELDS.map((f) => [f.name, String(formData.get(f.name) ?? "").trim()]));
    const result = await submitOnboardingForm(answers);
    setBusy(false);
    if (result.success) {
      toast.success("Onboarding details sent to our team.");
      setEditing(false);
      router.refresh();
    } else {
      toast.error(result.error || "Could not submit. Please try again.");
    }
  };

  return (
    <div className="space-y-6">
      {latest && !editing ? (
        <Section title="Onboarding received" icon={CheckCircle2}>
          <div className="mb-4 flex flex-col items-center gap-2 text-center">
            <StatusPill status={latest.status || "submitted"} />
            <p className="text-xs text-[var(--lit-text-muted,#52677C)]">Sent {fmtDate(latest.created_at)} · our team reviews it before the kickoff call.</p>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {FIELDS.map((f) => {
              const v = latest.answers_json?.[f.name];
              return (
                <div key={f.name} className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-4">
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">{f.label}</dt>
                  <dd className="mt-1 break-words text-sm text-[var(--lit-ink,#121826)]">{typeof v === "string" && v ? v : "—"}</dd>
                </div>
              );
            })}
          </dl>
          <div className="mt-5 flex justify-center">
            <button type="button" onClick={() => setEditing(true)} className={`${primaryBtn} bg-white text-[var(--lit-navy,#0B2545)] ring-1 ring-[var(--lit-border-light,#DFE7EF)] hover:bg-[var(--lit-cloud,#F7F9FC)] hover:text-[var(--lit-navy,#0B2545)]`}>
              Send updated details
            </button>
          </div>
        </Section>
      ) : (
        <Section title="Project onboarding" icon={ClipboardList}>
          <p className="-mt-2 mb-5 text-center text-sm text-[var(--lit-text-muted,#52677C)]">
            Tell us about your project so the kickoff starts with the right plan. Your answers go straight to the team assigned to you.
          </p>
          <form action={submit} className="space-y-4">
            {FIELDS.map((f) => (
              <div key={f.name}>
                <label htmlFor={`ob-${f.name}`} className="mb-1.5 block text-xs font-semibold text-[var(--lit-navy,#0B2545)]">{f.label}</label>
                <textarea id={`ob-${f.name}`} name={f.name} rows={f.rows} maxLength={3000} placeholder={f.placeholder} className={input} required={f.name === "projectGoals"} />
              </div>
            ))}
            <div className="flex flex-col items-center gap-2 pt-1 sm:flex-row sm:justify-center">
              <button type="submit" disabled={busy} className={`${primaryBtn} w-full sm:w-auto sm:min-w-[220px]`}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
                {busy ? "Sending…" : "Submit onboarding"}
              </button>
              {latest ? (
                <button type="button" onClick={() => setEditing(false)} className="h-10 px-4 text-sm font-semibold text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-navy,#0B2545)]">
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </Section>
      )}
    </div>
  );
}
