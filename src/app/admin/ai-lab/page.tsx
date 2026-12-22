import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminCard, AdminEmpty, AdminPageHeader, AdminStat } from "../components/ui";
import { ConceptsGuide } from "./ConceptsGuide";
import { loadAiLab } from "./load";

export const metadata: Metadata = {
  title: "AI Lab | Admin | Logic Intelligence Technologies",
  description: "LIT's own Logic models: auto-learning data, weekly training runs, scores and the neuron-to-agent guide.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const ist = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "—");
const mb = (b: number) => `${(b / 1_048_576).toFixed(1)} MB`;

export default async function AiLabPage() {
  await requireCapabilityPage("status.read", "/admin/ai-lab");
  const lab = await loadAiLab();
  const total = lab.examples.conversation + lab.examples.rating + lab.examples.teacher;
  const best = lab.scores.reduce<number | null>((m, s) => (s.score !== null && (m === null || s.score > m) ? s.score : m), null);
  return (
    <div className="space-y-6">
      <AdminBackLink />
      <AdminPageHeader
        title="AI Lab"
        description="LIT's own Logic models. Every week the auto-learning job collects consented chats and teacher answers, trains a model, scores it on held-out questions and stores it privately. A model serves users only after it beats the current engine."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Training examples" value={total.toLocaleString("en-IN")} hint={`Last added ${ist(lab.lastExampleAt)}`} />
        <AdminStat label="Users opted in" value={lab.optedIn} hint="Settings › Use my chats to improve Logic" />
        <AdminStat label="From chats / ratings / teacher" value={`${lab.examples.conversation} / ${lab.examples.rating} / ${lab.examples.teacher}`} />
        <AdminStat label="Best fact score" value={best === null ? "—" : best.toFixed(3)} hint="Held-out questions, 0 to 1" tone={best !== null && best >= 0.5 ? "good" : "default"} />
      </div>

      <AdminCard title="Weekly training runs">
        {lab.scores.length === 0 ? (
          <AdminEmpty title="No runs yet" body="The first run starts automatically on Monday at 02:30 IST, or run “LIT — Logic Auto-Learning” from GitHub Actions." />
        ) : (
          <ul className="divide-y divide-[var(--lit-border,#DFE7EF)] text-sm">
            {lab.scores.map((s) => (
              <li key={s.day} className="flex items-center justify-between py-2">
                <span>{s.day}</span>
                <span className="font-mono">{s.score === null ? "—" : s.score.toFixed(3)}</span>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>

      <AdminCard title="Stored checkpoints (private)">
        {lab.checkpoints.length === 0 ? (
          <AdminEmpty title="No checkpoints yet" body="Each weekly run stores its model in the private logic-models bucket." />
        ) : (
          <ul className="divide-y divide-[var(--lit-border,#DFE7EF)] text-sm">
            {lab.checkpoints.map((c) => (
              <li key={c.name} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="break-all font-mono text-xs">{c.name}</span>
                <span className="text-neutral-500">{mb(c.size)} · {ist(c.updatedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>

      <AdminCard title="From a neuron to an AI agent">
        <ConceptsGuide />
      </AdminCard>
    </div>
  );
}
