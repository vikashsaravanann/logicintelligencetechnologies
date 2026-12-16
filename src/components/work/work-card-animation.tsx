import React from "react";
import { Cpu, ShieldCheck, Activity, Zap, Layers, Globe } from "lucide-react";

interface WorkCardAnimationProps {
  slug: string;
  category: string;
  title: string;
  accentLabel?: string;
}

const WORK_VISUAL_SPECS: Record<
  string,
  {
    node: string;
    stack: string;
    telemetry: string;
    badge: string;
    accentColor: string;
    bars: number[];
  }
> = {
  "ai-customer-chat": {
    node: "omnichannel://agent-router",
    stack: "WhatsApp · IG · Discord · TG",
    telemetry: "99.94% SLA · <380ms",
    badge: "AI Routing Live",
    accentColor: "text-sky-400",
    bars: [65, 82, 54, 94, 78, 98, 88],
  },
  "online-store": {
    node: "commerce://checkout-mesh",
    stack: "Next.js · Edge Cache · Online Payments",
    telemetry: "Sub-90ms Cart Sync",
    badge: "D2C Engine Active",
    accentColor: "text-emerald-400",
    bars: [58, 76, 84, 72, 95, 89, 96],
  },
  "clinic-booking-system": {
    node: "health://abdm-scheduler",
    stack: "FHIR · RBAC · SMS Nudges",
    telemetry: "Zero Double-Bookings",
    badge: "Clinical Sync",
    accentColor: "text-teal-400",
    bars: [70, 68, 85, 90, 82, 91, 94],
  },
  "gst-billing-software": {
    node: "saas://tenant-billing",
    stack: "PostgreSQL · Audit · Webhooks",
    telemetry: "Multi-Tenant Isolation",
    badge: "Audit Logging On",
    accentColor: "text-indigo-400",
    bars: [62, 79, 88, 75, 92, 85, 97],
  },
  "ai-phone-receptionist": {
    node: "voice://sip-neural-core",
    stack: "WebRTC · Streaming STT · CRM",
    telemetry: "340ms Voice Turn",
    badge: "Voice Agent Live",
    accentColor: "text-amber-400",
    bars: [74, 88, 69, 95, 84, 91, 93],
  },
  "restaurant-ordering-system": {
    node: "ops://kitchen-dispatch",
    stack: "Realtime DB · UPI · POS Sync",
    telemetry: "Multi-Outlet Dispatch",
    badge: "Live Fulfillment",
    accentColor: "text-cyan-400",
    bars: [60, 84, 78, 90, 86, 94, 91],
  },
};

export default function WorkCardAnimation({
  slug,
  category,
  title,
  accentLabel,
}: WorkCardAnimationProps) {
  const spec = WORK_VISUAL_SPECS[slug] || {
    node: `lit-work://${slug}`,
    stack: "Next.js · TypeScript · Cloud",
    telemetry: "Production Verified",
    badge: "System Live",
    accentColor: "text-sky-400",
    bars: [64, 78, 84, 72, 90, 86, 95],
  };

  return (
    <div className="relative w-full aspect-[16/10] overflow-hidden bg-[#0B1528] text-white p-5 flex flex-col justify-between border-b border-slate-800/80">
      {/* Subtle Matrix Background (mirrors IndustryCardAnimation) */}
      <div className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(#38BDF8_1px,transparent_1px)] [background-size:14px_14px]" />
      <div className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full bg-[#1565C0]/25 blur-2xl group-hover:bg-[#1FA9A2]/30 transition-colors duration-500" />

      {/* Top Header */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#45D9D2] bg-slate-900/90 border border-slate-700/80 px-2.5 py-1 rounded-full flex items-center gap-1.5">
          <Layers className="w-3 h-3 text-sky-400" />
          {category}
        </span>
        <span className="flex items-center gap-1.5 text-[9px] font-mono font-semibold text-emerald-400 bg-emerald-950/80 border border-emerald-800/80 px-2.5 py-0.5 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          {spec.badge}
        </span>
      </div>

      {/* Center Animated Architecture Pulse */}
      <div className="relative z-10 my-2 flex items-center justify-between gap-3 bg-slate-900/80 border border-slate-800/90 rounded-xl px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 mb-0.5">
            <Cpu className="w-3 h-3 text-sky-400 shrink-0" />
            <span className="truncate">{spec.node}</span>
          </div>
          <p className={`text-xs font-mono font-bold ${spec.accentColor} truncate`}>
            {accentLabel || spec.stack}
          </p>
        </div>

        {/* Animated Equalizer / Throughput Bars */}
        <div className="flex items-end gap-1 h-8 shrink-0" aria-hidden="true">
          {spec.bars.map((height, i) => (
            <span
              key={i}
              style={{ height: `${height}%`, animationDelay: `${i * 140}ms` }}
              className="w-1 rounded-full bg-gradient-to-t from-[#1565C0] to-[#45D9D2] animate-pulse"
            />
          ))}
        </div>
      </div>

      {/* Bottom Telemetry & Title Bar */}
      <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-slate-400 pt-2.5 border-t border-slate-800/80">
        <span className="flex items-center gap-1.5 text-slate-300 truncate max-w-[60%]">
          <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
          <span className="truncate">{title}</span>
        </span>
        <span className="text-sky-400 font-semibold flex items-center gap-1 shrink-0">
          <Activity className="w-3 h-3" />
          {spec.telemetry}
        </span>
      </div>
    </div>
  );
}
