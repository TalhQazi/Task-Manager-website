import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/admin/apiClient";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { HardDrive, MemoryStick, Server, Network } from "lucide-react";

interface ResourceUsage {
  total: number;
  used: number;
  free: number;
}

interface NetworkSummary {
  primaryName?: string;
  totalCapacityMbps?: number;
  rxMbps?: number;
  txMbps?: number;
  totalMbps?: number;
  availableMbps?: number;
  loadPercent?: number | null;
}

interface SystemStats {
  hostname?: string;
  platform?: string;
  uptimeSeconds?: number;
  cpuCount?: number;
  cpuUsage?: number;
  ram?: ResourceUsage;
  disk?: ResourceUsage | null;
  network?: NetworkSummary | null;
}

const USED_COLOR = "#f43f5e"; // rose-500
const FREE_COLOR = "#10b981"; // emerald-500

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 0) return "0 GB";
  const gb = bytes / 1024 ** 3;
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / 1024 ** 2;
  return `${mb.toFixed(0)} MB`;
}

function UsagePie({
  title,
  icon,
  usage,
  mode = "bytes",
}: {
  title: string;
  icon: React.ReactNode;
  usage: ResourceUsage | null | undefined;
  mode?: "bytes" | "percent" | "mbps";
}) {
  if (!usage || !usage.total) {
    return (
      <div className="bg-white/[0.02] border border-white/10 rounded-xl p-6 flex flex-col">
        <div className="flex items-center gap-2 text-white/80 font-semibold mb-4">
          {icon}
          {title}
        </div>
        <div className="flex-1 flex items-center justify-center text-white/40 text-sm min-h-[180px]">
          Data unavailable
        </div>
      </div>
    );
  }

  const usedPct = usage.total > 0 ? Math.round((usage.used / usage.total) * 100) : 0;
  const data = [
    { name: mode === "bytes" ? "Used" : "Load", value: usage.used },
    { name: mode === "bytes" ? "Available" : mode === "percent" ? "Idle" : "Free Capacity", value: usage.free },
  ];

  const formatMbpsVal = (v: number) => {
    if (v >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 2)} Gbps`;
    if (v > 0 && v < 0.1) return `${(v * 1000).toFixed(1)} Kbps`;
    return `${v.toFixed(v >= 10 || v === 0 ? 1 : 2)} Mbps`;
  };
  const formatVal = (v: number) =>
    mode === "percent" ? `${v}%` : mode === "mbps" ? formatMbpsVal(v) : formatBytes(v);
  const usedLabel = mode === "bytes" ? "Used" : "Load";
  const freeLabel = mode === "percent" ? "Idle" : "Available";
  const totalLabel = mode === "bytes" ? "Total" : "Capacity";

  return (
    <div className="bg-white/[0.02] border border-white/10 rounded-xl p-6 flex flex-col">
      <div className="flex items-center gap-2 text-white/80 font-semibold mb-2">
        {icon}
        {title}
      </div>

      <div className="relative h-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={2}
              stroke="none"
            >
              <Cell fill={USED_COLOR} />
              <Cell fill={FREE_COLOR} />
            </Pie>
            <Tooltip
              formatter={(value: number, name: string) => [formatVal(value), name]}
              contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }}
              itemStyle={{ color: "#e2e8f0" }}
            />
          </PieChart>
        </ResponsiveContainer>
        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-bold text-white">{usedPct}%</span>
          <span className="text-[11px] text-white/50 uppercase tracking-wider">{mode === "bytes" ? "Used" : "Load"}</span>
        </div>
      </div>

      <div className="mt-4 space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-white/70">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: USED_COLOR }} />
            {usedLabel}
          </span>
          <span className="text-white font-medium">{formatVal(usage.used)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-white/70">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: FREE_COLOR }} />
            {freeLabel}
          </span>
          <span className="text-white font-medium">{formatVal(usage.free)}</span>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 pt-2">
          <span className="text-white/50">{totalLabel}</span>
          <span className="text-white/80 font-medium">{formatVal(usage.total)}</span>
        </div>
      </div>
    </div>
  );
}

export function SystemResourcePies() {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchStats = async () => {
      try {
        const data = await apiFetch<SystemStats>("/api/health/system");
        if (!mounted) return;
        setStats(data);
        setError(false);
      } catch (err) {
        console.error("Failed to fetch system stats", err);
        if (mounted) setError(true);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // refresh every 30s
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="bg-[#121A2F] border border-white/10 rounded-2xl shadow-xl p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6 flex-wrap gap-2">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Server className="h-5 w-5 text-blue-400" />
          Host Resources
        </h2>
        {stats?.hostname && (
          <span className="text-xs text-white/40">{stats.hostname}</span>
        )}
      </div>

      {loading ? (
        <div className="text-white/60 text-sm py-10 text-center">Loading system resources...</div>
      ) : error ? (
        <div className="text-white/40 text-sm py-10 text-center">Failed to load system resources.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          <UsagePie
            title="CPU Load"
            icon={<Server className="h-4 w-4 text-purple-400" />}
            usage={stats?.cpuUsage !== undefined ? { total: 100, used: stats.cpuUsage, free: Math.max(100 - stats.cpuUsage, 0) } : null}
            mode="percent"
          />
          <UsagePie
            title="RAM Usage"
            icon={<MemoryStick className="h-4 w-4 text-amber-400" />}
            usage={stats?.ram}
          />
          <UsagePie
            title="Server Disk Space"
            icon={<HardDrive className="h-4 w-4 text-blue-400" />}
            usage={stats?.disk}
          />
          <UsagePie
            title={`LAN Card Load${stats?.network?.primaryName && stats.network.primaryName !== "None" ? ` (${stats.network.primaryName})` : ""}`}
            icon={<Network className="h-4 w-4 text-sky-400" />}
            usage={
              stats?.network?.totalCapacityMbps
                ? {
                    total: stats.network.totalCapacityMbps,
                    used: stats.network.totalMbps || 0,
                    free: stats.network.availableMbps ?? Math.max(stats.network.totalCapacityMbps - (stats.network.totalMbps || 0), 0),
                  }
                : null
            }
            mode="mbps"
          />
        </div>
      )}
    </div>
  );
}
