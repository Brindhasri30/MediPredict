import React, { useState, useEffect } from "react";
import { Server, Activity, Database, RefreshCw } from "lucide-react";
import type { ServiceHealth } from "@/hooks/useSystemHealth";
import { StatusBadge } from "./StatusBadge";

type ServiceKey = "ml" | "backend" | "database";

interface ServiceStatusCardProps {
  service: ServiceKey;
  health: ServiceHealth;
  onRetry: () => void;
}

const SERVICE_META: Record<
  ServiceKey,
  { label: string; Icon: React.ElementType; description: string; errorHint: string; port: string }
> = {
  ml: {
    label: "ML Service",
    Icon: Server,
    description: "Runs demand forecasting models and SHAP explainability analysis.",
    errorHint: "ML service is not responding. Check that it's running on port 8000.",
    port: "8000",
  },
  backend: {
    label: "Backend API",
    Icon: Activity,
    description: "Spring Boot REST API — handles all data requests and business logic.",
    errorHint: "Backend is not responding. Check that it's running on port 8080.",
    port: "8080",
  },
  database: {
    label: "Database",
    Icon: Database,
    description: "PostgreSQL database — stores historical demand and resource data.",
    errorHint: "Database connection failed. Verify PostgreSQL is running and accessible via the backend.",
    port: "5432",
  },
};

function formatRelativeTime(date: Date | null): string {
  if (!date) return "Never";
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 5) return "just now";
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

/** Re-renders every 5s so relative time stays fresh */
function useRelativeTime(date: Date | null): string {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!date) return;
    const id = setInterval(() => setTick((t) => t + 1), 5000);
    return () => clearInterval(id);
  }, [date]);
  return formatRelativeTime(date);
}

/** Skeleton shimmer for the first-load checking state */
const SkeletonLine: React.FC<{ width: string }> = ({ width }) => (
  <span
    className={`inline-block rounded bg-gray-200 dark:bg-gray-700 animate-pulse h-3 ${width}`}
    aria-hidden
  />
);

export const ServiceStatusCard: React.FC<ServiceStatusCardProps> = ({
  service,
  health,
  onRetry,
}) => {
  const meta = SERVICE_META[service];
  const relativeTime = useRelativeTime(health.lastChecked);
  const isFirstLoad = health.status === "checking" && health.lastChecked === null;
  const isOffline = health.status === "offline";

  const iconColorClass =
    health.status === "online"
      ? "text-emerald-500 dark:text-emerald-400"
      : health.status === "degraded"
      ? "text-amber-500 dark:text-amber-400"
      : health.status === "offline"
      ? "text-rose-500 dark:text-rose-400"
      : "text-gray-400 dark:text-gray-500";

  const borderClass =
    health.status === "online"
      ? "border-emerald-100 dark:border-emerald-900/40"
      : health.status === "degraded"
      ? "border-amber-100 dark:border-amber-900/40"
      : health.status === "offline"
      ? "border-rose-100 dark:border-rose-900/40"
      : "border-gray-100 dark:border-gray-700/60";

  return (
    <div
      className={`
        group relative flex flex-col gap-3 p-4 rounded-xl border bg-white dark:bg-gray-800/80
        shadow-sm hover:shadow-md transition-all duration-300
        ${borderClass}
      `}
      aria-label={`${meta.label} status: ${health.status}`}
    >
      {/* Tooltip */}
      <div
        className="
          absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50
          w-56 rounded-lg bg-gray-900 dark:bg-gray-700 text-white text-xs px-3 py-2 text-center
          opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200
          shadow-lg
        "
        role="tooltip"
      >
        {meta.description}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900 dark:border-t-gray-700" />
      </div>

      {/* Header row: icon + label */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className={`
              p-2 rounded-lg transition-colors duration-300
              ${
                health.status === "online"
                  ? "bg-emerald-50 dark:bg-emerald-950/40"
                  : health.status === "degraded"
                  ? "bg-amber-50 dark:bg-amber-950/40"
                  : health.status === "offline"
                  ? "bg-rose-50 dark:bg-rose-950/40"
                  : "bg-gray-100 dark:bg-gray-700/60"
              }
            `}
          >
            <meta.Icon className={`h-4 w-4 transition-colors duration-300 ${iconColorClass}`} aria-hidden />
          </div>
          <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {meta.label}
          </span>
        </div>
        {isFirstLoad ? (
          <SkeletonLine width="w-16" />
        ) : (
          <StatusBadge status={health.status} size="sm" />
        )}
      </div>

      {/* Stats row: latency + last checked */}
      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
        <span>
          {isFirstLoad ? (
            <SkeletonLine width="w-20" />
          ) : health.latencyMs !== null ? (
            <>
              <span className="font-medium text-gray-700 dark:text-gray-300">
                {health.latencyMs}
              </span>{" "}
              ms
            </>
          ) : (
            <span className="italic">—</span>
          )}
        </span>
        <span>
          {isFirstLoad ? (
            <SkeletonLine width="w-14" />
          ) : (
            relativeTime
          )}
        </span>
      </div>

      {/* Offline hint + retry */}
      {isOffline && (
        <div className="mt-1 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 rounded-lg px-3 py-2 border border-rose-100 dark:border-rose-900/40">
          <p>{meta.errorHint}</p>
          <button
            type="button"
            onClick={onRetry}
            className="
              mt-1.5 inline-flex items-center gap-1 text-rose-700 dark:text-rose-300
              font-semibold underline underline-offset-2 hover:text-rose-900 dark:hover:text-rose-100
              focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded
              transition-colors
            "
            aria-label={`Retry connection to ${meta.label}`}
          >
            <RefreshCw className="h-3 w-3" aria-hidden />
            Retry
          </button>
        </div>
      )}
    </div>
  );
};

