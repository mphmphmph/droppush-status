"use client";

import { useCallback, useEffect, useState } from "react";

interface ServiceResult {
  name: string;
  status: "operational" | "degraded" | "down";
  responseTime: number | null;
  category: "core" | "dependency";
  checkedAt: string;
}

interface StatusResponse {
  overall: "operational" | "degraded" | "down";
  services: ServiceResult[];
  checkedAt: string;
}

const STATUS_CONFIG = {
  operational: { label: "Operational", text: "text-emerald-400", dot: "bg-emerald-400" },
  degraded: { label: "Degraded", text: "text-yellow-400", dot: "bg-yellow-400" },
  down: { label: "Down", text: "text-red-400", dot: "bg-red-400" },
} as const;

const OVERALL_MESSAGES = {
  operational: "All Systems Operational",
  degraded: "Some Systems Degraded",
  down: "Service Disruption Detected",
} as const;

export default function StatusPage() {
  const [data, setData] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch status");
      const json: StatusResponse = await res.json();
      setData(json);
      setError(null);
    } catch {
      setError("Unable to fetch status. Retrying...");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, [fetchStatus]);
  const coreServices = data?.services.filter((s) => s.category === "core") ?? [];
  const dependencies = data?.services.filter((s) => s.category === "dependency") ?? [];
  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <header className="mb-10">
          <h1 className="text-2xl font-bold tracking-tight">DropPush Status</h1>
          <p className="mt-1 text-sm text-neutral-500">Real-time service monitoring</p>
        </header>
        {loading && !data ? (
          <div className="flex items-center gap-2 text-neutral-400">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-600 border-t-white" />
            Checking services...
          </div>
        ) : error && !data ? (
          <div className="rounded-lg border border-red-900 bg-red-950/50 p-4 text-red-400">{error}</div>
        ) : data ? (
          <>
            <OverallBanner overall={data.overall} />
            <section className="mt-8">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">Core Services</h2>
              <div className="divide-y divide-neutral-800 rounded-lg border border-neutral-800 bg-neutral-900/50">
                {coreServices.map((service) => (
                  <ServiceRow key={service.name} service={service} />
                ))}
              </div>
            </section>
            <section className="mt-8">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">Third-Party Dependencies</h2>
              <div className="divide-y divide-neutral-800 rounded-lg border border-neutral-800 bg-neutral-900/50">
                {dependencies.map((service) => (
                  <ServiceRow key={service.name} service={service} />
                ))}
              </div>
            </section>
            <section className="mt-8">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">Incident History</h2>
              <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-6 text-center text-sm text-neutral-500">
                No incidents reported.
              </div>
            </section>
            <footer className="mt-10 flex items-center justify-between text-xs text-neutral-600">
              <span>Last checked: {new Date(data.checkedAt).toLocaleString()}</span>
              <span>Auto-refreshes every 30s</span>
            </footer>
          </>
        ) : null}
      </div>
    </main>
  );
}

function OverallBanner({ overall }: { overall: StatusResponse["overall"] }) {
  const config = STATUS_CONFIG[overall];
  return (
    <div className="flex items-center gap-3 rounded-lg border border-neutral-800 bg-neutral-900/50 px-5 py-4">
      <div className={`h-3 w-3 rounded-full ${config.dot} animate-pulse`} />
      <span className={`text-lg font-semibold ${config.text}`}>{OVERALL_MESSAGES[overall]}</span>
    </div>
  );
}

function ServiceRow({ service }: { service: ServiceResult }) {
  const config = STATUS_CONFIG[service.status];
  return (
    <div className="flex items-center justify-between px-5 py-3.5">
      <div className="flex items-center gap-3">
        <div className={`h-2 w-2 rounded-full ${config.dot}`} />
        <span className="text-sm font-medium text-neutral-200">{service.name}</span>
      </div>
      <div className="flex items-center gap-4">
        {service.responseTime !== null && (
          <span className="text-xs text-neutral-500 font-mono">{service.responseTime}ms</span>
        )}
        <span className={`text-xs font-medium ${config.text}`}>{config.label}</span>
      </div>
    </div>
  );
}
