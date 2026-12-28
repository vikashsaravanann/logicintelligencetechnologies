import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminButtonLink, AdminCard, AdminEmpty, AdminPageHeader, AdminStat } from "../components/ui";
import { NeuralNetwork } from "./NeuralNetwork";
import { loadAiLab } from "./load";
import { buildTrainingNetwork } from "@/lib/admin/ai-lab-network";

export const metadata: Metadata = {
  title: "AI Lab | Admin | Logic Intelligence Technologies",
  description: "LIT's own Logic models: training data, weekly runs and stored checkpoints.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const ist = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "—");
const mb = (b: number) => `${(b / 1_048_576).toFixed(1)} MB`;

export default async function AiLabPage() {
  await requireCapabilityPage("status.read", "/admin/ai-lab");
  const lab = await loadAiLab();
  const total = lab.examples.conversation + lab.examples.rating + lab.examples.teacher + lab.examples.correction;
  const best = lab.scores.reduce<number | null>((m, s) => (s.score !== null && (m === null || s.score > m) ? s.score : m), null);
  const complete = lab.curriculum.filter((u) => u.total > 0 && u.done === u.total).length;
  const newest = lab.scores.map((s) => s.day).sort().at(-1);
  return (
    <div className="space-y-6">
      <AdminBackLink />
      <AdminPageHeader title="AI Lab" actions={<AdminButtonLink href="/admin/ai-lab/lessons">Lessons from Chats</AdminButtonLink>} />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-7">
        <AdminStat label="Training examples" value={total.toLocaleString("en-IN")} />
        <AdminStat label="Users opted in" value={lab.optedIn} />
        <AdminStat label="From chats" value={lab.examples.conversation.toLocaleString("en-IN")} />
        <AdminStat label="From ratings" value={lab.examples.rating.toLocaleString("en-IN")} />
        <AdminStat label="Teacher answers" value={lab.examples.teacher.toLocaleString("en-IN")} />
        <AdminStat label="Mistakes corrected" value={lab.examples.correction.toLocaleString("en-IN")} />
        <AdminStat label="Best fact score" value={best === null ? "—" : best.toFixed(3)} tone={best !== null && best >= 0.5 ? "good" : "default"} />
      </div>

      <NeuralNetwork network={buildTrainingNetwork(lab)} />

      <AdminCard title="Skill curriculum">
        <p className="mb-4 text-sm">
          <strong>{complete} of {lab.curriculum.length} skills complete.</strong>{" "}
          {lab.scores.length ? `Last training run: ${new Date(`${newest}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", dateStyle: "long" })}.` : "No training run yet."}{" "}
          The model learns new lessons in the next run (every Monday at 02:30 IST).
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {lab.curriculum.map((u) => {
            const pct = u.total ? Math.round((100 * u.done) / u.total) : 0;
            return (
              <li key={u.unit} className="text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span>{u.unit}</span>
                  <span className="font-mono text-xs text-neutral-500">{u.done}/{u.total}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10" role="progressbar" aria-label={u.unit} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-sky-500" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </AdminCard>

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
    </div>
  );
}
