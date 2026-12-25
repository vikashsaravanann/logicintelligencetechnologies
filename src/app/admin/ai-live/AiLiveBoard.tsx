"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Activity, AlertTriangle, Bot, Code2, Gauge, Globe, MessageCircle, MessagesSquare, Plug, Send, Terminal } from "lucide-react";
import type { AiLiveSnapshot, AiSource, ModelLive } from "@/lib/admin/ai-live";

const POLL_MS = 15_000;
/** Every refresh costs a little server time, so an open but unused page stops by itself. */
const IDLE_STOP_MS = 10 * 60_000;

const SOURCE_ICON: Record<AiSource, typeof Globe> = {
  web: Globe,
  api: Code2,
  cli: Terminal,
  mcp: Plug,
  telegram: Send,
  whatsapp: MessageCircle,
  instagram: MessagesSquare,
};

const ENGINE_LABEL: Record<string, string> = {
  "openai/gpt-oss-20b": "GPT-OSS 20B",
  "openai/gpt-oss-120b": "GPT-OSS 120B",
  "qwen/qwen3.8-27b": "Qwen 3.8 27B",
  "user's provider": "User's provider",
  "LIT search": "LIT search sources",
};

const nf = new Intl.NumberFormat("en-IN");
const timeIST = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" });

type Point = { x: number; y: number };
type Path = { key: string; d: string; count: number; active: boolean };

/**
 * Live board: sources → models → engines, drawn as a flow diagram whose links
 * animate in proportion to the last hour's traffic, plus per-model cards and a
 * recent-requests feed. Polls a server action; pauses while the tab is hidden.
 */
export function AiLiveBoard({ initial }: { initial: AiLiveSnapshot }) {
  const [snap, setSnap] = useState(initial);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const lastUse = useRef(0);
  const [ago, setAgo] = useState(0);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/ai-live", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setSnap((await res.json()) as AiLiveSnapshot);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Skips hidden tabs, and pauses when nobody has touched the page for a while.
  const refresh = useCallback(() => {
    if (document.hidden) return;
    if (Date.now() - lastUse.current > IDLE_STOP_MS) return setPaused(true);
    void load();
  }, [load]);

  useEffect(() => {
    lastUse.current = Date.now();
    const used = () => {
      lastUse.current = Date.now();
      setPaused((was) => {
        if (was) void load();
        return false;
      });
    };
    const events = ["pointermove", "keydown", "scroll", "touchstart"] as const;
    events.forEach((name) => window.addEventListener(name, used, { passive: true }));
    return () => events.forEach((name) => window.removeEventListener(name, used));
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(refresh, POLL_MS);
    const vis = () => !document.hidden && refresh();
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [refresh]);

  useEffect(() => {
    const tick = () => setAgo(Math.max(0, Math.round((Date.now() - Date.parse(snap.generatedAt)) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [snap.generatedAt]);

  const errorRate = snap.totals.last24h ? Math.round((snap.totals.errors24h / snap.totals.last24h) * 1000) / 10 : 0;

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes litFlow { to { stroke-dashoffset: -28; } }
        @keyframes litPing { 0% { transform: scale(1); opacity: .55 } 80%,100% { transform: scale(2.4); opacity: 0 } }
        @keyframes litRise { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }
        .lit-flow { stroke-dasharray: 6 8; animation: litFlow var(--lit-speed, 1.6s) linear infinite; }
        .lit-ping { animation: litPing 1.6s cubic-bezier(0,0,.2,1) infinite; }
        .lit-rise { animation: litRise .35s ease-out both; }
        @media (prefers-reduced-motion: reduce) { .lit-flow, .lit-ping, .lit-rise { animation: none !important; } }
      `}</style>

      {/* Status line */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <span className="relative flex h-2.5 w-2.5">
            <span className="lit-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          {failed ? "Not updating" : paused ? "Paused" : "Live"}
        </span>
        <span className="text-[var(--lit-text-muted,#52677C)]">
          {failed ? "The numbers could not be refreshed. Trying again by itself." : paused ? "Move the mouse to continue." : refreshing ? "Refreshing…" : `Updated ${ago}s ago · refreshes every 15 s`}
        </span>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Activity} label="Last 5 minutes" value={nf.format(snap.totals.last5m)} />
        <Stat icon={Gauge} label="Last hour" value={nf.format(snap.totals.last1h)} />
        <Stat icon={Bot} label="Last 24 hours" value={nf.format(snap.totals.last24h)} />
        <Stat icon={AlertTriangle} label="Errors (24 h)" value={`${errorRate}%`} tone={errorRate > 5 ? "warn" : "ok"} />
      </div>

      <FlowDiagram snap={snap} />

      {/* Model cards */}
      <section aria-labelledby="models-h">
        <h2 id="models-h" className="mb-3 text-base font-semibold text-[var(--lit-navy,#0B2545)]">Models</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {snap.models.map((m) => (
            <ModelCard key={m.id} m={m} />
          ))}
        </div>
      </section>

      {/* Recent requests */}
      <section aria-labelledby="recent-h" className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 sm:p-5">
        <h2 id="recent-h" className="mb-3 text-base font-semibold text-[var(--lit-navy,#0B2545)]">Latest requests</h2>
        {snap.recent.length === 0 ? (
          <p className="text-sm text-[var(--lit-text-muted,#52677C)]">No AI requests in the last 24 hours.</p>
        ) : (
          <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
            {snap.recent.map((r, i) => {
              const Icon = SOURCE_ICON[r.source];
              return (
                <li key={`${r.at}-${i}`} className="lit-rise flex items-center gap-3 py-2.5 text-sm" style={{ animationDelay: `${i * 25}ms` }}>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${r.ok ? "bg-emerald-500" : "bg-rose-500"}`} aria-label={r.ok ? "Succeeded" : "Failed"} />
                  <Icon className="h-4 w-4 shrink-0 text-sky-600" aria-hidden />
                  <span className="min-w-0 flex-1 break-words font-medium text-[var(--lit-navy,#0B2545)]">{r.model}{r.keyName ? <span className="font-normal text-[var(--lit-text-muted,#52677C)]"> · key “{r.keyName}”</span> : null}</span>
                  <span className="hidden tabular-nums text-[var(--lit-text-muted,#52677C)] md:inline">{r.ok ? `${nf.format(r.tokens)} tokens` : `Error ${r.status ?? ""}`}</span>
                  <span className="hidden text-[var(--lit-text-muted,#52677C)] sm:inline">
                    {r.latencyMs !== null ? `${(r.latencyMs / 1000).toFixed(1)} s` : "—"}
                  </span>
                  <span className="tabular-nums text-[var(--lit-text-muted,#52677C)]">{timeIST(r.at)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone = "ok" }: { icon: typeof Globe; label: string; value: string; tone?: "ok" | "warn" }) {
  return (
    <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
        <Icon className={`h-4 w-4 ${tone === "warn" ? "text-amber-600" : "text-sky-600"}`} aria-hidden />
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--lit-navy,#0B2545)]">{value}</p>
    </div>
  );
}

function ModelCard({ m }: { m: ModelLive }) {
  const max = Math.max(1, ...m.perMinute);
  const active = m.last5m > 0;
  return (
    <article className={`rounded-2xl border bg-white p-4 transition-shadow ${active ? "border-sky-300 shadow-[0_0_0_3px_rgba(14,165,233,0.12)]" : "border-[var(--lit-border-light,#DFE7EF)]"}`}>
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-[var(--lit-navy,#0B2545)]">{m.label}</h3>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${active ? "bg-sky-50 text-sky-700" : "bg-slate-50 text-slate-500"}`}>
          <span className="relative flex h-2 w-2">
            {active && <span className="lit-ping absolute inline-flex h-full w-full rounded-full bg-sky-500" />}
            <span className={`relative inline-flex h-2 w-2 rounded-full ${active ? "bg-sky-500" : "bg-slate-300"}`} />
          </span>
          {active ? "Working" : "Idle"}
        </span>
      </header>
      <div className="mt-3 flex h-10 items-end gap-[2px]" role="img" aria-label={`Requests per minute over the last 30 minutes for ${m.label}`}>
        {m.perMinute.map((v, i) => (
          <span key={i} className={`flex-1 rounded-sm transition-[height] duration-500 ${v ? "bg-sky-500" : "bg-slate-100"}`} style={{ height: `${Math.max(8, (v / max) * 100)}%` }} />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div>
          <dt className="text-[var(--lit-text-muted,#52677C)]">1 h</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-[var(--lit-navy,#0B2545)]">{nf.format(m.last1h)}</dd>
        </div>
        <div>
          <dt className="text-[var(--lit-text-muted,#52677C)]">Avg time</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-[var(--lit-navy,#0B2545)]">{m.avgLatencyMs !== null ? `${(m.avgLatencyMs / 1000).toFixed(1)} s` : "—"}</dd>
        </div>
        <div>
          <dt className="text-[var(--lit-text-muted,#52677C)]">Errors</dt>
          <dd className={`mt-0.5 font-semibold tabular-nums ${m.errorRate > 5 ? "text-rose-600" : "text-[var(--lit-navy,#0B2545)]"}`}>{m.errorRate}%</dd>
        </div>
      </dl>
      <p className="mt-3 break-words text-[11px] text-[var(--lit-text-muted,#52677C)]">
        Engines: {m.engines.map((e) => ENGINE_LABEL[e] ?? e).join(" → ")} · {nf.format(m.tokens24h)} tokens today
      </p>
    </article>
  );
}

function FlowDiagram({ snap }: { snap: AiLiveSnapshot }) {
  const wrap = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  const [paths, setPaths] = useState<Path[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const engines = [...new Set(snap.models.flatMap((m) => m.engines))];
  const setNode = (key: string) => (el: HTMLElement | null) => {
    if (el) nodes.current.set(key, el);
    else nodes.current.delete(key);
  };

  const measure = useCallback(() => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    const edge = (key: string, side: "l" | "r"): Point | null => {
      const r = nodes.current.get(key)?.getBoundingClientRect();
      if (!r || r.width === 0) return null;
      return { x: (side === "r" ? r.right : r.left) - box.left, y: r.top + r.height / 2 - box.top };
    };
    const curve = (a: Point, b: Point) => {
      const mx = (a.x + b.x) / 2;
      return `M${a.x},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`;
    };
    const out: Path[] = [];
    for (const l of snap.links) {
      const a = edge(`s:${l.source}`, "r");
      const b = edge(`m:${l.model}`, "l");
      if (a && b) out.push({ key: `s-${l.source}-${l.model}`, d: curve(a, b), count: l.count, active: true });
    }
    for (const m of snap.models) {
      m.engines.forEach((e, i) => {
        const a = edge(`m:${m.id}`, "r");
        const b = edge(`e:${e}`, "l");
        if (a && b) out.push({ key: `e-${m.id}-${e}`, d: curve(a, b), count: i === 0 ? m.last1h : 0, active: i === 0 && m.last1h > 0 });
      });
    }
    setSize({ w: box.width, h: box.height });
    setPaths(out);
  }, [snap]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [measure]);

  const maxCount = Math.max(1, ...paths.map((p) => p.count));

  return (
    <section aria-labelledby="flow-h" className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-gradient-to-br from-sky-50/60 via-white to-white p-4 sm:p-6">
      <h2 id="flow-h" className="text-base font-semibold text-[var(--lit-navy,#0B2545)]">How requests flow (last hour)</h2>
      <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)]">Moving lines are live traffic; faster and thicker means more requests. Grey lines are fallback engines.</p>

      <div ref={wrap} className="relative mt-5 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)] md:gap-10 lg:gap-16">
        <svg className="pointer-events-none absolute inset-0 hidden md:block" width={size.w} height={size.h} aria-hidden>
          {paths.map((p) => (
            <path
              key={p.key}
              d={p.d}
              fill="none"
              stroke={p.active ? "#0EA5E9" : "#CBD5E1"}
              strokeOpacity={p.active ? 0.9 : 0.55}
              strokeWidth={p.active ? 1.5 + (p.count / maxCount) * 3 : 1}
              className={p.active ? "lit-flow" : undefined}
              style={p.active ? ({ ["--lit-speed" as string]: `${Math.max(0.5, 2.2 - (p.count / maxCount) * 1.6)}s` } as React.CSSProperties) : undefined}
            />
          ))}
        </svg>

        <Column title="Where it comes from">
          {snap.sources.map((s) => {
            const Icon = SOURCE_ICON[s.id];
            return (
              <Node key={s.id} refCb={setNode(`s:${s.id}`)} active={s.last1h > 0}>
                <Icon className="h-4 w-4 shrink-0 text-sky-600" aria-hidden />
                <span className="flex-1 truncate">{s.label}</span>
                <span className="tabular-nums text-xs text-[var(--lit-text-muted,#52677C)]">{nf.format(s.last1h)}</span>
              </Node>
            );
          })}
        </Column>

        <Column title="Model that answers">
          {snap.models.map((m) => (
            <Node key={m.id} refCb={setNode(`m:${m.id}`)} active={m.last5m > 0} strong>
              <Bot className="h-4 w-4 shrink-0 text-sky-600" aria-hidden />
              <span className="flex-1 truncate">{m.label}</span>
              <span className="tabular-nums text-xs text-[var(--lit-text-muted,#52677C)]">{nf.format(m.last1h)}</span>
            </Node>
          ))}
        </Column>

        <Column title="Engine that runs it">
          {engines.map((e) => (
            <Node key={e} refCb={setNode(`e:${e}`)} active={snap.models.some((m) => m.engines[0] === e && m.last1h > 0)}>
              <Gauge className="h-4 w-4 shrink-0 text-sky-600" aria-hidden />
              <span className="flex-1 truncate">{ENGINE_LABEL[e] ?? e}</span>
            </Node>
          ))}
        </Column>
      </div>
    </section>
  );
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="relative z-10 flex flex-col justify-center gap-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">{title}</p>
      {children}
    </div>
  );
}

function Node({ refCb, active, strong, children }: { refCb: (el: HTMLElement | null) => void; active: boolean; strong?: boolean; children: React.ReactNode }) {
  return (
    <div
      ref={refCb}
      className={`flex min-h-[40px] items-center gap-2 rounded-xl border bg-white px-3 py-2 text-sm transition-colors duration-500 ${
        active ? "border-sky-300 text-[var(--lit-navy,#0B2545)] shadow-sm" : "border-[var(--lit-border-light,#DFE7EF)] text-slate-500"
      } ${strong ? "font-semibold" : "font-medium"}`}
    >
      {children}
    </div>
  );
}
