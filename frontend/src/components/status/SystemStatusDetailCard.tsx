import React, { useState } from "react";
import { RefreshCw, Timer, ChevronDown, ChevronUp, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SystemHealth } from "@/hooks/useSystemHealth";
import { ServiceStatusCard } from "./ServiceStatusCard";
import { useToast } from "./Toast";

interface SystemStatusDetailCardProps {
  health: SystemHealth;
}

export const SystemStatusDetailCard: React.FC<SystemStatusDetailCardProps> = ({
  health,
}) => {
  const { showToast } = useToast();
  const [expanded, setExpanded] = useState<boolean>(true);

  const onlineCount = [health.ml, health.backend, health.database].filter(
    (s) => s.status === "online"
  ).length;

  const handleRefresh = async () => {
    health.refresh();

    setTimeout(() => {
      const offlineServices: string[] = [];
      if (health.ml.status === "offline") offlineServices.push("ML Service");
      if (health.backend.status === "offline") offlineServices.push("Backend");
      if (health.database.status === "offline") offlineServices.push("Database");

      if (offlineServices.length > 0) {
        showToast("error", `${offlineServices.join(", ")} not responding`);
      } else {
        showToast("success", "System health refreshed — all services operational");
      }
    }, 2000);
  };

  return (
    <div
      id="system-status-card"
      className="surface-card overflow-hidden transition-all duration-200"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex items-center gap-2.5 text-left group cursor-pointer focus:outline-none"
        >
          <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              System Telemetry
            </h3>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
              {onlineCount}/3 online
            </span>
          </div>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200" />
          )}
        </button>

        <div className="flex items-center gap-3">
          {/* Auto-refresh countdown */}
          <span className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 font-medium font-mono tabular-nums">
            <Timer className="h-3 w-3" aria-hidden />
            {health.autoRefreshSecondsLeft}s
          </span>

          {/* Manual refresh */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={health.isRefreshing}
            className="h-7 px-2.5 text-xs"
            aria-label="Refresh system health"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${health.isRefreshing ? "animate-spin" : ""}`}
              aria-hidden
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Service Tiles Grid */}
      {expanded && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 sm:p-5">
          <ServiceStatusCard
            service="ml"
            health={health.ml}
            onRetry={health.refresh}
          />
          <ServiceStatusCard
            service="backend"
            health={health.backend}
            onRetry={health.refresh}
          />
          <ServiceStatusCard
            service="database"
            health={health.database}
            onRetry={health.refresh}
          />
        </div>
      )}
    </div>
  );
};
