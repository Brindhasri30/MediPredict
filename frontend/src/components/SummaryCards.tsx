import React from "react";
import { Link } from "react-router-dom";
import { Users, Activity, AlertTriangle, ShieldAlert, ArrowUpRight } from "lucide-react";
import type { DashboardSummary } from "@/types/api";

interface SummaryCardsProps {
  summary: DashboardSummary | null;
  totalRecords?: number;
  loading: boolean;
}

const SkeletonValue = () => (
  <div className="h-8 w-28 rounded-lg bg-slate-200/80 dark:bg-slate-800 animate-pulse mt-1" />
);

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  summary,
  totalRecords = 10956,
  loading,
}) => {
  const formatNumber = (num: number) =>
    new Intl.NumberFormat("en-US").format(num);

  const recordCount = summary?.anomalies?.total_records || totalRecords;
  const anomalyCount = summary?.anomalies?.anomaly_records || 0;
  const criticalAnomalies = summary?.anomalies?.critical_severity_count || 0;
  const surgeCount = summary?.anomalies?.patient_surge_count || 0;
  const anomalyPct = summary?.anomalies?.anomaly_percentage;

  const anyShortageCount =
    summary?.resources?.records_with_any_shortage ||
    summary?.optimization?.total_shortage_records ||
    0;
  const criticalPriorityCount =
    summary?.optimization?.critical_priority_records || 0;
  const mostAffectedDept = summary?.optimization?.most_affected_department;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {/* 1. Patient Days Logged */}
      <Link
        to="/historical-data"
        className="group relative overflow-hidden surface-card p-5 hover:border-blue-300/80 dark:hover:border-blue-800 hover:shadow-md transition-all duration-200"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-400 opacity-80" />
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Patient Days Logged
          </span>
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-xl group-hover:scale-105 transition-transform">
            <Users className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          {loading ? (
            <SkeletonValue />
          ) : (
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
              {formatNumber(recordCount)}
            </p>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex items-center justify-between">
            <span className="font-medium text-emerald-600 dark:text-emerald-400">
              View daily visit history
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </p>
        </div>
      </Link>

      {/* 2. Avg Daily Outpatient Load */}
      <Link
        to="/departments"
        className="group relative overflow-hidden surface-card p-5 hover:border-indigo-300/80 dark:hover:border-indigo-800 hover:shadow-md transition-all duration-200"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-500 opacity-80" />
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Avg Daily Visits
          </span>
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl group-hover:scale-105 transition-transform">
            <Activity className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          {loading ? (
            <SkeletonValue />
          ) : (
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
              186.9
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 ml-1.5">
                patients/day
              </span>
            </p>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex items-center justify-between">
            <span>Across 7 outpatient units</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
          </p>
        </div>
      </Link>

      {/* 3. Unusual Surge & Drop Alerts */}
      <Link
        to="/anomalies"
        className="group relative overflow-hidden surface-card p-5 hover:border-amber-300/80 dark:hover:border-amber-800 hover:shadow-md transition-all duration-200"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500 opacity-80" />
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Unusual Surge Alerts
          </span>
          <div
            className={`p-2.5 rounded-xl group-hover:scale-105 transition-transform ${
              anomalyCount > 0
                ? "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400"
                : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          {loading ? (
            <SkeletonValue />
          ) : (
            <div className="flex items-baseline gap-2 flex-wrap">
              <p className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
                {formatNumber(anomalyCount)}
              </p>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100/90 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 tabular-nums">
                {surgeCount} surges
              </span>
            </div>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex items-center justify-between">
            <span>
              {criticalAnomalies > 0
                ? `${criticalAnomalies} severe spikes${anomalyPct != null ? ` (${anomalyPct.toFixed(1)}%)` : ""}`
                : "Unexpected demand spikes & dips"}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-amber-600 transition-colors" />
          </p>
        </div>
      </Link>

      {/* 4. Staffing & Bed Shortages */}
      <Link
        to="/resources"
        className="group relative overflow-hidden surface-card p-5 hover:border-rose-300/80 dark:hover:border-rose-800 hover:shadow-md transition-all duration-200"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 to-pink-500 opacity-80" />
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Staffing &amp; Bed Gaps
          </span>
          <div
            className={`p-2.5 rounded-xl group-hover:scale-105 transition-transform ${
              criticalPriorityCount > 0
                ? "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
                : "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"
            }`}
          >
            <ShieldAlert className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          {loading ? (
            <SkeletonValue />
          ) : (
            <div className="flex items-baseline gap-2 flex-wrap">
              <p className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
                {formatNumber(anyShortageCount)}
              </p>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100/90 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300 tabular-nums">
                {criticalPriorityCount} urgent
              </span>
            </div>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex items-center justify-between">
            <span className="truncate">
              {mostAffectedDept
                ? `Highest need: ${mostAffectedDept}`
                : "Doctors, nurses, beds & OPD rooms"}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-rose-600 transition-colors shrink-0" />
          </p>
        </div>
      </Link>
    </div>
  );
};
