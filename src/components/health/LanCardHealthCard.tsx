import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/admin/apiClient";
import { cn } from "@/lib/admin/utils";
import { formatDistanceToNow } from "date-fns";
import {
  Network,
  ArrowDownLeft,
  ArrowUpRight,
  Gauge,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
  Activity,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface LanInterfaceInfo {
  name: string;
  description: string;
  isPhysical: boolean;
  operState: string;
  carrierUp: boolean;
  duplex: string;
  mac: string;
  ipv4: string;
  ipv6: string;
  capacityMbps: number | null;
  rxMbps: number;
  txMbps: number;
  totalMbps: number;
  loadPercent: number | null;
  rxBytesTotal: number;
  txBytesTotal: number;
  rxErrors: number;
  txErrors: number;
}

interface NetworkHealthPayload {
  collectedAt: string;
  hostname?: string;
  platform?: string;
  summary: {
    primaryName: string;
    primaryDescription: string;
    primaryIpv4: string;
    interfaceCount: number;
    activeCount: number;
    totalCapacityMbps: number;
    rxMbps: number;
    txMbps: number;
    totalMbps: number;
    availableMbps: number;
    loadPercent: number | null;
    status: "healthy" | "warning" | "critical" | "down" | "unavailable";
  };
  interfaces: LanInterfaceInfo[];
}

interface ThroughputPoint {
  time: string;
  rx: number;
  tx: number;
}

function formatCapacity(mbps: number | null | undefined): string {
  if (!mbps || mbps <= 0) return "Unknown";
  if (mbps >= 1000) {
    const gbps = mbps / 1000;
    return `${Number.isInteger(gbps) ? gbps : gbps.toFixed(1)} Gbps (${mbps.toLocaleString()} Mbps)`;
  }
  return `${mbps.toLocaleString()} Mbps`;
}

function formatThroughput(mbps: number): string {
  if (!Number.isFinite(mbps) || mbps <= 0) return "0.00 Mbps";
  if (mbps < 0.1) {
    const kbps = mbps * 1000;
    return `${kbps.toFixed(1)} Kbps`;
  }
  if (mbps >= 1000) {
    return `${(mbps / 1000).toFixed(2)} Gbps`;
  }
  return `${mbps.toFixed(2)} Mbps`;
}

function formatBytesTotal(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(val >= 100 ? 0 : 1)} ${units[idx]}`;
}

export function LanCardHealthCard() {
  const [data, setData] = useState<NetworkHealthPayload | null>(null);
  const [history, setHistory] = useState<ThroughputPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchNetwork = async (manual = false) => {
    try {
      if (manual) setRefreshing(true);
      const res = await apiFetch<NetworkHealthPayload>("/api/health/network");
      setData(res);
      setError(null);
      setLastUpdated(new Date());

      const label = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setHistory((prev) => [
        ...prev.slice(-23),
        {
          time: label,
          rx: Number((res.summary?.rxMbps || 0).toFixed(3)),
          tx: Number((res.summary?.txMbps || 0).toFixed(3)),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load LAN card telemetry");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void fetchNetwork();
    const timer = setInterval(() => void fetchNetwork(false), 5000);
    return () => clearInterval(timer);
  }, []);

  const summary = data?.summary;
  const status = summary?.status || "unavailable";
  const loadPct = summary?.loadPercent ?? 0;

  const statusMeta =
    status === "critical"
      ? {
          label: "Critical Load",
          bg: "bg-red-500/15 text-red-300 border-red-500/30",
          dot: "#ef4444",
          Icon: AlertTriangle,
        }
      : status === "warning"
      ? {
          label: "High Load",
          bg: "bg-amber-500/15 text-amber-300 border-amber-500/30",
          dot: "#f59e0b",
          Icon: AlertTriangle,
        }
      : status === "down" || status === "unavailable"
      ? {
          label: status === "down" ? "Link Down" : "Unavailable",
          bg: "bg-slate-500/15 text-slate-300 border-slate-500/30",
          dot: "#94a3b8",
          Icon: WifiOff,
        }
      : {
          label: "Healthy",
          bg: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
          dot: "#10b981",
          Icon: CheckCircle2,
        };

  const StatusIcon = statusMeta.Icon;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-sky-400/15 bg-gradient-to-b from-[#141d33] to-[#101728] shadow-xl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/40 to-transparent" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-400/20 bg-gradient-to-br from-sky-500/15 to-blue-600/5">
            <Network className="h-5 w-5 text-sky-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              LAN Card &amp; Network Load
              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                live 5s
              </span>
            </h2>
            <p className="text-xs text-white/45">
              {summary?.primaryName && summary.primaryName !== "None"
                ? `${summary.primaryName}${summary.primaryDescription ? ` — ${summary.primaryDescription}` : ""}${summary.primaryIpv4 ? ` (${summary.primaryIpv4})` : ""}`
                : "Host NIC link capacity & real-time RX/TX bandwidth utilization"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
              statusMeta.bg
            )}
          >
            <span className="relative flex h-2 w-2">
              <span
                className="relative inline-flex h-2 w-2 rounded-full"
                style={{ backgroundColor: statusMeta.dot }}
              />
            </span>
            <StatusIcon className="h-3.5 w-3.5" />
            {statusMeta.label}
          </span>
          <button
            type="button"
            onClick={() => void fetchNetwork(true)}
            aria-label="Refresh LAN card health"
            className="rounded-lg border border-white/10 p-2 text-white/50 transition-colors hover:bg-white/5 hover:text-white"
          >
            <RefreshCw className={cn("h-4 w-4", (loading || refreshing) && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 space-y-6">
        {loading && !data ? (
          <div className="py-10 text-center text-sm text-white/50">Reading LAN card telemetry...</div>
        ) : error && !data ? (
          <div className="py-10 text-center text-sm text-rose-300">{error}</div>
        ) : (
          <>
            {/* Summary Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 flex items-center gap-3">
                <Gauge className="h-5 w-5 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">
                    {formatCapacity(summary?.totalCapacityMbps)}
                  </div>
                  <div className="text-[11px] text-white/45">LAN Card Capacity</div>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 flex items-center gap-3">
                <Activity className="h-5 w-5 text-indigo-400 shrink-0" />
                <div className="min-w-0">
                  <div
                    className={cn(
                      "text-sm font-bold truncate",
                      loadPct >= 90
                        ? "text-red-300"
                        : loadPct >= 70
                        ? "text-amber-300"
                        : "text-emerald-300"
                    )}
                  >
                    {formatThroughput(summary?.totalMbps || 0)}
                    {summary?.loadPercent !== null && summary?.loadPercent !== undefined
                      ? ` (${summary.loadPercent}%)`
                      : ""}
                  </div>
                  <div className="text-[11px] text-white/45">Current Total Load</div>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 flex items-center gap-3">
                <ArrowDownLeft className="h-5 w-5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-emerald-300 truncate">
                    {formatThroughput(summary?.rxMbps || 0)}
                  </div>
                  <div className="text-[11px] text-white/45">Download / Inbound (RX)</div>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 flex items-center gap-3">
                <ArrowUpRight className="h-5 w-5 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-amber-300 truncate">
                    {formatThroughput(summary?.txMbps || 0)}
                  </div>
                  <div className="text-[11px] text-white/45">Upload / Outbound (TX)</div>
                </div>
              </div>
            </div>

            {/* Live Throughput Graph */}
            {history.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold text-white/70">
                    Real-Time LAN Load (Mbps)
                  </span>
                  <div className="flex items-center gap-4 text-[11px] text-white/50">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" /> RX (Inbound)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-400" /> TX (Outbound)
                    </span>
                    {lastUpdated && (
                      <span className="text-white/35">
                        Updated {formatDistanceToNow(lastUpdated, { addSuffix: true })}
                      </span>
                    )}
                  </div>
                </div>
                <div className="h-[160px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={history} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="lanRxGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="lanTxGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                      <XAxis dataKey="time" stroke="#ffffff40" fontSize={10} minTickGap={24} />
                      <YAxis stroke="#ffffff40" fontSize={10} />
                      <Tooltip
                        formatter={(value: number, name: string) => [
                          formatThroughput(value),
                          name === "rx" ? "Inbound (RX)" : "Outbound (TX)",
                        ]}
                        contentStyle={{
                          backgroundColor: "#1e293b",
                          border: "1px solid #334155",
                          borderRadius: "8px",
                        }}
                        itemStyle={{ color: "#e2e8f0" }}
                      />
                      <Area
                        type="monotone"
                        dataKey="rx"
                        stroke="#10b981"
                        strokeWidth={2}
                        fill="url(#lanRxGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="tx"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        fill="url(#lanTxGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Detected LAN Card Interfaces */}
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-white/45">
                Network Adapters ({data?.interfaces?.length || 0})
              </div>

              {(data?.interfaces || []).length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.015] p-6 text-center text-sm text-white/45">
                  No active LAN interfaces detected on this host.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data?.interfaces.map((nic) => {
                    const pct = nic.loadPercent ?? 0;
                    const barColor =
                      pct >= 90 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-sky-400";
                    const isUp = nic.operState === "up";

                    return (
                      <div
                        key={nic.name}
                        className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-white text-sm">{nic.name}</span>
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border",
                                  isUp
                                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                    : "bg-slate-500/15 text-slate-300 border-slate-500/30"
                                )}
                              >
                                {isUp ? "UP" : nic.operState}
                              </span>
                              {nic.duplex && nic.duplex !== "unknown" && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/5 text-white/60 border border-white/10">
                                  {nic.duplex} duplex
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-white/45 truncate mt-0.5">
                              {nic.description}
                              {nic.ipv4 ? ` • ${nic.ipv4}` : ""}
                              {nic.mac ? ` • ${nic.mac}` : ""}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-bold text-sky-300">
                              {formatCapacity(nic.capacityMbps)}
                            </div>
                            <div className="text-[10px] text-white/40">Link Capacity</div>
                          </div>
                        </div>

                        {/* Load progress bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-white/60">
                              Current Load:{" "}
                              <span className="font-semibold text-white">
                                {formatThroughput(nic.totalMbps)}
                              </span>
                            </span>
                            <span className="font-mono font-semibold text-white">
                              {nic.loadPercent !== null ? `${nic.loadPercent}%` : "N/A"}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={cn("h-full rounded-full transition-all duration-500", barColor)}
                              style={{ width: `${Math.max(nic.totalMbps > 0 ? 2 : 0, Math.min(100, pct))}%` }}
                            />
                          </div>
                        </div>

                        {/* RX / TX details */}
                        <div className="grid grid-cols-3 gap-2 pt-1 border-t border-white/5 text-[11px]">
                          <div>
                            <div className="text-white/40">RX Rate</div>
                            <div className="font-semibold text-emerald-300">
                              {formatThroughput(nic.rxMbps)}
                            </div>
                            <div className="text-[10px] text-white/35">
                              Total {formatBytesTotal(nic.rxBytesTotal)}
                            </div>
                          </div>
                          <div>
                            <div className="text-white/40">TX Rate</div>
                            <div className="font-semibold text-amber-300">
                              {formatThroughput(nic.txMbps)}
                            </div>
                            <div className="text-[10px] text-white/35">
                              Total {formatBytesTotal(nic.txBytesTotal)}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-white/40">Errors</div>
                            <div
                              className={cn(
                                "font-semibold",
                                nic.rxErrors + nic.txErrors > 0 ? "text-rose-300" : "text-white/75"
                              )}
                            >
                              {nic.rxErrors + nic.txErrors}
                            </div>
                            <div className="text-[10px] text-white/35">RX/TX err</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
