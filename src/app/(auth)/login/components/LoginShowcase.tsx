"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown, Layers, BookOpen, Users } from "lucide-react";

const SHOWCASE_ITEMS = [
  {
    id: "create",
    title: "Create with Logic",
    desc: "Architect full-stack systems, generate clean `.docx`/`.pdf` project proposals, and author verified TypeScript or Python implementations using Logic Swift 1.0, Core 1.0, or Apex 1.0.",
    icon: Layers,
    video: "/videos/landscape/lit-rebrand-720.mp4",
    poster: "/videos/posters/lit-rebrand.jpg",
    badge: "System Architecture & Code",
  },
  {
    id: "knowledge",
    title: "Bring your knowledge",
    desc: "Ingest PDFs, technical specs, financial briefs, and multi-column tables. Hybrid RRF RAG and live web verification preserve structure, citations, and exact figures.",
    icon: BookOpen,
    video: "/videos/landscape/brand-720.mp4",
    poster: "/videos/posters/brand.jpg",
    badge: "Hybrid RAG & Live Research",
  },
  {
    id: "collaborate",
    title: "Connect CLI, MCP & Console",
    desc: "Plug Logic Super Intelligence directly into Claude Code, OpenAI Codex CLI, Cursor, and Antigravity via Streamable HTTP MCP (`/api/mcp`), SDKs, or our native desktop app.",
    icon: Users,
    video: "/videos/landscape/scale-720.mp4",
    poster: "/videos/posters/scale.jpg",
    badge: "MCP · CLI · Console APIs",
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

      {/* Accordion + True 16:9 Landscape Video Stage */}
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
                  <div className="pb-5 pr-2">
                    <p className="text-[14.5px] leading-relaxed text-[#52677C]">{item.desc}</p>
                    {/* Inline mobile 16:9 landscape video preview */}
                    <div className="mt-4 overflow-hidden rounded-2xl border border-[#DFE7EF] bg-[#F7F9FC] p-2 lg:hidden">
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#0D1117]">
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

        {/* Desktop interactive 16:9 landscape video frame */}
        <div className="hidden lg:col-span-7 lg:block">
          <div className="rounded-[28px] border border-[#DFE7EF] bg-[#F7F9FC] p-3 shadow-sm">
            <div className="relative aspect-video w-full overflow-hidden rounded-[22px] bg-[#0B1220]">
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
                <span className="text-xs font-medium text-white/80">Logic Swift · Core · Prism · Forge · Apex</span>
              </div>
            </div>
          </div>

          {/* 3 uniform 16:9 landscape preview selectors */}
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
                <div className="relative aspect-video overflow-hidden rounded-xl bg-[#0B1220]">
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
