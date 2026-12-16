"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown, Layers, BookOpen, Users } from "lucide-react";

const SHOWCASE_ITEMS = [
  {
    id: "create",
    title: "Create with Logic",
    desc: "Draft websites, full-stack code, structured `.docx`/`.pdf` briefs, and ready-to-paste CLI prompts in seconds using Logic Opus 0.1, Cadence 0.1, or Symphony 0.1.",
    icon: Layers,
    video: "/videos/portrait/r1-preview.mp4",
    poster: "/videos/posters/r1.jpg",
    badge: "Canvas & Document Export",
  },
  {
    id: "knowledge",
    title: "Bring your knowledge",
    desc: "Upload PDFs, scanned question papers, DOCX briefs, or spreadsheets. Grounded Hybrid RAG & vision OCR extract tables accurately and check live web sources.",
    icon: BookOpen,
    video: "/videos/portrait/r2-preview.mp4",
    poster: "/videos/posters/r2.jpg",
    badge: "Vision OCR & Live Research",
  },
  {
    id: "collaborate",
    title: "Build with your CLI & team",
    desc: "Connect Logic Super Intelligence directly into Claude Code, Codex, Cursor, and Antigravity via MCP, or deploy the terminal CLI across your repositories.",
    icon: Users,
    video: "/videos/portrait/r6-preview.mp4",
    poster: "/videos/posters/r6.jpg",
    badge: "MCP · CLI · Console SDKs",
  },
] as const;

export function LoginShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = SHOWCASE_ITEMS[activeIdx] ?? SHOWCASE_ITEMS[0];

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="font-lora text-[clamp(2rem,4vw,2.75rem)] font-medium tracking-tight text-[#141413]">
          Meet Logic Super Intelligence
        </h2>
        <p className="mt-4 text-[16px] leading-relaxed text-[#52677C] sm:text-[18px]">
          Logic Super Intelligence is an AI assistant built by Logic Intelligence Technologies and grounded to be accurate, transparent, and fast for your best work.
        </p>
      </div>

      {/* Accordion + Video Stage (matches mobile expandable rows & desktop split media) */}
      <div className="mt-12 grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="divide-y divide-[#DFE7EF] border-y border-[#DFE7EF] lg:col-span-5">
          {SHOWCASE_ITEMS.map((item, idx) => {
            const open = idx === activeIdx;
            const Icon = item.icon;
            return (
              <div key={item.id} className="py-1">
                <button
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:text-[#1565C0]"
                >
                  <span className="flex items-center gap-3 text-[16px] font-medium text-[#141413]">
                    <Icon className="h-5 w-5 shrink-0 text-[#52677C]" />
                    {item.title}
                  </span>
                  {open ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#52677C]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#52677C]" />
                  )}
                </button>
                {open ? (
                  <div className="pb-5 pr-4">
                    <p className="text-[14.5px] leading-relaxed text-[#52677C]">{item.desc}</p>
                    {/* Inline mobile video preview inside expanded accordion */}
                    <div className="mt-4 overflow-hidden rounded-2xl border border-[#DFE7EF] bg-[#F7F9FC] p-2 lg:hidden">
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0D1117]">
                        <video
                          key={item.video}
                          src={item.video}
                          poster={item.poster}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/70 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                          {item.badge}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Desktop interactive video frame */}
        <div className="hidden lg:col-span-7 lg:block">
          <div className="rounded-[28px] border border-[#DFE7EF] bg-[#F7F9FC] p-3 shadow-sm">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px] bg-[#0B1220]">
              <video
                key={current.video}
                src={current.video}
                poster={current.poster}
                autoPlay
                loop
                muted
                playsInline
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/30 to-transparent px-5 pb-4 pt-10">
                <span className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                  {current.badge}
                </span>
                <span className="text-xs font-medium text-white/80">Logic Opus · Cadence · Symphony 0.1</span>
              </div>
            </div>
          </div>

          {/* 3 quick preview thumbnails matching 3-video flow */}
          <div className="mt-4 grid grid-cols-3 gap-3">
            {SHOWCASE_ITEMS.map((v, i) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveIdx(i)}
                className={`group overflow-hidden rounded-2xl border p-1.5 text-left transition ${
                  i === activeIdx
                    ? "border-[#141413] bg-white shadow-xs"
                    : "border-[#DFE7EF] bg-[#F7F9FC] opacity-80 hover:opacity-100"
                }`}
              >
                <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-[#0B1220]">
                  <video
                    src={v.video}
                    poster={v.poster}
                    muted
                    playsInline
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <p className="mt-1.5 truncate px-1 text-[11.5px] font-semibold text-[#141413]">{v.title}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
