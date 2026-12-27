"use client";

import { formatIST } from "@/lib/format/datetime";
import { useEffect, useState } from "react";

type HealthResponse = {
  status: string;
  timestamp: string;
  services: Record<string, string>;
};

function isHealthResponse(value: unknown): value is HealthResponse {
  if (typeof value !== "object" || value === null || !("services" in value)) return false;
  const candidate = value as { status?: unknown; timestamp?: unknown; services?: unknown };
  return (
    typeof candidate.status === "string" &&
    typeof candidate.timestamp === "string" &&
    typeof candidate.services === "object" &&
    candidate.services !== null &&
    Object.values(candidate.services).every((state) => typeof state === "string")
  );
}

function displayState(state: string | undefined): string {
  if (!state) return "Unknown";
  return state.replaceAll("_", " ");
}

function stateClass(state: string | undefined): string {
  if (state === "ok") return "bg-emerald-100 text-emerald-800";
  if (state === "degraded" || state === "unhealthy") return "bg-rose-100 text-rose-800";
  return "bg-slate-100 text-slate-700";
}

export function StatusBoard() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const refresh = async () => {
      try {
        const response = await fetch("/api/health", { cache: "no-store" });
        const payload: unknown = await response.json();
        if (!isHealthResponse(payload)) throw new Error("Invalid health response");
        if (active) {
          setHealth(payload);
          setError(null);
        }
      } catch {
        if (active) setError("Live health data is temporarily unavailable.");
      }

      if (active) timer = setTimeout(refresh, 60_000);
    };

    void refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const services = [
    { key: "gateway", label: "API gateway", state: health?.status },
    { key: "database", label: "Database", state: health?.services.database },
    { key: "redis", label: "Cache", state: health?.services.redis },
    { key: "email", label: "Email configuration", state: health?.services.email },
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-950 sm:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-sm font-semibold tracking-wide text-slate-600">
          Logic&nbsp;Intelligence&nbsp;Technologies
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Platform status</h1>
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold">Current service health</h2>
            <p className="text-sm text-slate-600" aria-live="polite">
              {error ??
                (health
                  ? health.status === "ok"
                    ? "Health checks responding"
                    : "One or more health checks need attention"
                  : "Checking live services...")}
            </p>
          </div>
          <ul className="mt-5 divide-y divide-slate-100">
            {services.map((service) => (
              <li
                key={service.key}
                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="font-medium">{service.label}</span>
                <span
                  className={`w-fit rounded-full px-3 py-1 text-sm capitalize ${stateClass(service.state)}`}
                >
                  {displayState(service.state)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-slate-500">
            {health
              ? `Last checked ${formatIST(health.timestamp, "datetime")} · refreshes every 60 seconds`
              : "Health checks refresh automatically every 60 seconds."}
          </p>
        </div>
      </div>
    </main>
  );
}
