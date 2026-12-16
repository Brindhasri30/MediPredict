import React from "react";
import { CheckCircle2, AlertTriangle, XCircle, Loader2 } from "lucide-react";
import type { ServiceStatus } from "@/hooks/useSystemHealth";

interface StatusBadgeProps {
  status: ServiceStatus;
  size?: "sm" | "md";
}

const CONFIG: Record<
  ServiceStatus,
  {
    label: string;
    dot: string;
    text: string;
    bg: string;
    border: string;
    Icon: React.ElementType;
    pulse: boolean;
  }
> = {
  online: {
    label: "Online",
    dot: "bg-emerald-500",
    text: "text-emerald-700 dark:text-emerald-300",
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    border: "border-emerald-200 dark:border-emerald-800",
    Icon: CheckCircle2,
    pulse: true,
  },
  degraded: {
    label: "Degraded",
    dot: "bg-amber-500",
    text: "text-amber-700 dark:text-amber-300",
    bg: "bg-amber-50 dark:bg-amber-950/40",
    border: "border-amber-200 dark:border-amber-800",
    Icon: AlertTriangle,
    pulse: false,
  },
  offline: {
    label: "Offline",
    dot: "bg-rose-500",
    text: "text-rose-700 dark:text-rose-300",
    bg: "bg-rose-50 dark:bg-rose-950/40",
    border: "border-rose-200 dark:border-rose-800",
    Icon: XCircle,
    pulse: false,
  },
  checking: {
    label: "Checking",
    dot: "bg-gray-400",
    text: "text-gray-500 dark:text-gray-400",
    bg: "bg-gray-50 dark:bg-gray-800/60",
    border: "border-gray-200 dark:border-gray-700",
    Icon: Loader2,
    pulse: false,
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = "sm",
}) => {
  const cfg = CONFIG[status];
  const isSmall = size === "sm";
  const iconSize = isSmall ? "h-3 w-3" : "h-3.5 w-3.5";
  const textSize = isSmall ? "text-[11px]" : "text-xs";
  const px = isSmall ? "px-2 py-0.5" : "px-2.5 py-1";

  return (
    <span
      className={`
        inline-flex items-center gap-1.5 rounded-full border font-semibold
        transition-all duration-300
        ${cfg.bg} ${cfg.border} ${cfg.text} ${px} ${textSize}
      `}
      aria-label={`Status: ${cfg.label}`}
    >
      {/* Dot */}
      <span className="relative flex h-2 w-2 shrink-0">
        {cfg.pulse && (
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${cfg.dot}`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${cfg.dot}`} />
      </span>

      {/* Icon + Label */}
      <cfg.Icon
        className={`${iconSize} ${status === "checking" ? "animate-spin" : ""} shrink-0`}
        aria-hidden
      />
      <span>{cfg.label}</span>
    </span>
  );
};

