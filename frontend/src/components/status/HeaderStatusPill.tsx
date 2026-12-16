import React, { useState, useRef, useEffect } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Loader2 } from "lucide-react";
import type { SystemHealth } from "@/hooks/useSystemHealth";
import { StatusBadge } from "./StatusBadge";

interface HeaderStatusPillProps {
  health: SystemHealth;
}

const OVERALL_CONFIG: Record<
  SystemHealth["overallStatus"],
  {
    label: string;
    dot: string;
    text: string;
    bg: string;
    border: string;
    Icon: React.ElementType;
  }
> = {
  operational: {
    label: "All systems operational",
    dot: "bg-emerald-500",
    text: "text-emerald-700 dark:text-emerald-300",
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    border: "border-emerald-200 dark:border-emerald-900",
    Icon: CheckCircle2,
  },
  degraded: {
    label: "Degraded",
    dot: "bg-amber-500",
    text: "text-amber-700 dark:text-amber-300",
    bg: "bg-amber-50 dark:bg-amber-950/40",
    border: "border-amber-200 dark:border-amber-900",
    Icon: AlertTriangle,
  },
  down: {
    label: "Service down",
    dot: "bg-rose-500",
    text: "text-rose-700 dark:text-rose-300",
    bg: "bg-rose-50 dark:bg-rose-950/40",
    border: "border-rose-200 dark:border-rose-900",
    Icon: XCircle,
  },
};

export const HeaderStatusPill: React.FC<HeaderStatusPillProps> = ({
  health,
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const cfg = OVERALL_CONFIG[health.overallStatus];
  const allChecking =
    health.ml.status === "checking" &&
    health.backend.status === "checking" &&
    health.database.status === "checking";

  // Close popover when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    if (open) document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);

  const handleClick = () => {
    setOpen((prev) => !prev);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={handleClick}
        className={`
          inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium
          transition-all duration-300 cursor-pointer
          focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1
          ${allChecking
            ? "bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400"
            : `${cfg.bg} ${cfg.border} ${cfg.text}`
          }
        `}
        aria-label={`System status: ${allChecking ? "Checking" : cfg.label}. Click to view details.`}
        aria-live="polite"
        aria-expanded={open}
      >
        {/* Dot */}
        <span className="relative flex h-2 w-2 shrink-0">
          {health.overallStatus === "operational" && !allChecking && (
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${cfg.dot}`} />
          )}
          <span
            className={`relative inline-flex h-2 w-2 rounded-full ${
              allChecking ? "bg-gray-400 animate-pulse" : cfg.dot
            }`}
          />
        </span>

        {allChecking ? (
          <>
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
            <span>Checking…</span>
          </>
        ) : (
          <>
            <cfg.Icon className="h-3 w-3" aria-hidden />
            <span>{cfg.label}</span>
          </>
        )}
      </button>

      {/* Popover */}
      {open && (
        <div
          className="
            absolute right-0 top-full mt-2 z-50
            w-72 rounded-xl border border-gray-200 dark:border-gray-700
            bg-white dark:bg-gray-800 shadow-xl
            p-4 space-y-2.5
            animate-slide-down
          "
          role="dialog"
          aria-label="System status details"
        >
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
            Service Status
          </p>
          {(["ml", "backend", "database"] as const).map((key) => {
            const svc = health[key];
            const labels: Record<string, string> = {
              ml: "ML Service",
              backend: "Backend API",
              database: "Database",
            };
            return (
              <div key={key} className="flex items-center justify-between">
                <span className="text-xs text-gray-700 dark:text-gray-300 font-medium">
                  {labels[key]}
                </span>
                <StatusBadge status={svc.status} size="sm" />
              </div>
            );
          })}
          <div className="border-t border-gray-100 dark:border-gray-700 pt-2 mt-2 flex items-center justify-between">
            <span className="text-[11px] text-gray-400">
              Auto-checks every 30s
            </span>
            <button
              type="button"
              onClick={() => {
                health.refresh();
              }}
              className="
                text-xs text-indigo-600 dark:text-indigo-400 font-medium
                hover:underline underline-offset-2
                focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded cursor-pointer
              "
            >
              Refresh now
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
