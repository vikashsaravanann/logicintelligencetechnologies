import type { Metadata } from "next";
import Link from "next/link";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AdminBackLink } from "../../components/AdminBackLink";
import { AdminButtonLink, AdminEmpty, AdminPageHeader, adminButton } from "../../components/ui";
import { LessonRow, type Lesson } from "./LessonRow";

export const metadata: Metadata = { title: "Lessons from Chats | Admin | Logic Intelligence Technologies", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
const PAGE = 50;
const weekAgo = () => new Date(Date.now() - 7 * 86_400_000).toISOString();

export default async function LessonsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; week?: string }> }) {
  await requireCapabilityPage("support.reply", "/admin/ai-lab/lessons");
  const params = await searchParams, q = (params.q ?? "").trim().slice(0, 80), page = Math.min(Math.max(Math.trunc(Number(params.page)) || 1, 1), 1000), week = params.week === "1";
  let query = supabaseAdmin.from("agent_lessons").select("id, number, situation, how_they_ask, good_answer, tone, language, topic, weight, uses, status, source_day", { count: "exact" });
  // Only letters and digits reach the filter, so that nobody can write a filter of his own.
  const word = q.replace(/[^\p{L}\p{M}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();
  if (/^\d{1,9}$/.test(word)) query = query.eq("number", Number(word));
  else if (word) query = query.or(["situation", "how_they_ask", "good_answer", "topic"].map((c) => `${c}.ilike.%${word}%`).join(","));
  if (week) query = query.gte("created_at", weekAgo());
  const { data, error, count } = await query.order("number", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  const lessons = (data ?? []) as Lesson[], total = count ?? 0, link = (n: number) => `/admin/ai-lab/lessons?${new URLSearchParams({ ...(q ? { q } : {}), ...(week ? { week: "1" } : {}), page: String(n) })}`;
  return (
    <div className="space-y-6">
      <AdminBackLink href="/admin/ai-lab" label="AI Lab" />
      <AdminPageHeader title="Lessons from Chats" description="What the assistant learned from finished chats, without personal data. A lesson that is off is not used and not learned again." />
      <nav aria-label="Which lessons" className="flex flex-wrap gap-2">
        <Link href="/admin/ai-lab/lessons?week=1" aria-current={week ? "page" : undefined} className={adminButton(week ? "primary" : "secondary")}>Learned in the last 7 days</Link>
        <Link href="/admin/ai-lab/lessons" aria-current={week ? undefined : "page"} className={adminButton(week ? "secondary" : "primary")}>All lessons</Link>
      </nav>
      <form className="flex flex-col gap-2 sm:flex-row" role="search">
        <label htmlFor="lesson-search" className="sr-only">Search the lessons</label>
        <input id="lesson-search" type="search" name="q" defaultValue={q} placeholder="Word or number" className="min-h-10 w-full min-w-0 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white px-4 text-base sm:max-w-md sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0]/40" />
        {week ? <input type="hidden" name="week" value="1" /> : null}
        <button type="submit" className={adminButton("primary")}>Search</button>
      </form>
      {error ? (
        <AdminEmpty title="The lessons cannot be read" body="Please try again in a minute. If this stays, the table agent_lessons is missing in the database." />
      ) : lessons.length === 0 ? (
        <AdminEmpty title={q ? "No lesson fits" : week ? "Nothing new in the last 7 days" : "No lessons yet"} body={q ? "Try another word." : "The first ones come in the night after 1 January 2027. You can also write in your own chat: “Learn: when somebody asks …, answer …”."} />
      ) : (
        <ul className="space-y-3">{lessons.map((l) => <LessonRow key={`${l.id}:${l.good_answer}`} lesson={l} />)}</ul>
      )}
      {total > PAGE ? (
        <nav aria-label="Pages" className="flex items-center justify-between gap-2">
          {page > 1 ? <AdminButtonLink href={link(page - 1)}>Newer</AdminButtonLink> : <span />}
          <span className="text-sm text-[var(--lit-text-muted,#52677C)]">{total} lessons</span>
          {page * PAGE < total ? <AdminButtonLink href={link(page + 1)}>Older</AdminButtonLink> : <span />}
        </nav>
      ) : null}
    </div>
  );
}
