import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { COMPANY } from "@/config/company";
import { SharedChat } from "./shared-chat";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Shared chat · Logic Super Intelligence",
  description: "A conversation shared from Logic Super Intelligence by Logic Intelligence Technologies.",
  robots: { index: false, follow: false, nocache: true },
  openGraph: {
    type: "website",
    siteName: COMPANY.displayName,
    images: [
      {
        url: `${COMPANY.websiteUrl}/assets/logic-og-banner.jpg`,
        width: 1200,
        height: 630,
        alt: "Logic Super Intelligence",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: [`${COMPANY.websiteUrl}/assets/logic-og-banner.jpg`],
  },
};

const db = supabaseAdmin as any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Read-only public view of a chat someone shared with "Share in one tap". */
export default async function SharedChatPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(slug)) notFound();
  const share = await must(db.from("logic_shares").select("conversation_id, title, created_at").eq("slug", slug).is("revoked_at", null).maybeSingle());
  if (!share) notFound();
  const rows = await must(db
    .from("logic_messages")
    .select("role, content, model, created_at")
    .eq("conversation_id", share.conversation_id)
    .order("created_at", { ascending: true })
    .limit(400));
  const messages = ((rows ?? []) as { role: "user" | "assistant"; content: string; model: string | null }[]).map((m) => ({ role: m.role, content: m.content, model: m.model }));

  return (
    <main id="main-content" className="min-h-dvh bg-white">
      <header className="sticky top-0 z-10 border-b border-black/5 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          <Image src="/images/logos/products/logic-voice.webp" alt="" width={28} height={28} className="h-7 w-7 rounded-full object-cover" />
          <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-[var(--lit-navy,#0B2545)]">Logic Super Intelligence</span>
          <Link href="/logic/new" className="rounded-full bg-[#0EA5E9] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0284C7]">Try it</Link>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-8">
        <h1 className="text-[clamp(1.4rem,3vw,1.9rem)] font-semibold tracking-tight text-[var(--lit-ink,#0F172A)]">{share.title ?? "Shared chat"}</h1>
        <p className="mt-1 text-[13px] text-[var(--lit-text-muted,#52677C)]">
          Shared on {new Date(share.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}. Replies can contain mistakes.
        </p>
        <SharedChat messages={messages} />
        <div className="mt-10 rounded-[28px] bg-[var(--lit-cloud,#F7F9FC)] p-6 text-center ring-1 ring-black/5">
          <p className="text-[16px] font-semibold text-[var(--lit-ink,#0F172A)]">Continue this conversation</p>
          <p className="mt-1 text-[14px] text-[var(--lit-text-muted,#52677C)]">Sign in with your Logic&nbsp;Intelligence&nbsp;Technologies account to keep chatting from here.</p>
          <Link href={`/logic/new?continue=${encodeURIComponent(slug)}`} className="mt-4 inline-flex h-11 items-center rounded-full bg-[#0EA5E9] px-6 text-[14.5px] font-semibold text-white hover:bg-[#0284C7]">
            Continue this chat
          </Link>
        </div>
      </div>
    </main>
  );
}
