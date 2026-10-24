import React from "react";
import { Users, Activity, AlertTriangle, ShieldAlert, TrendingUp } from "lucide-react";
import type { DashboardSummary } from "@/types/api";

interface SummaryCardsProps {
  summary: DashboardSummary | null;
  totalRecords?: number;
  loading: boolean;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  summary,
  totalRecords = 10956,
  loading
}) => {
  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-US").format(num);
  };

  const anomalyCount = summary?.anomalies?.anomaly_records || 0;
  const criticalAnomalies = summary?.anomalies?.critical_severity_count || 0;
  const surgeCount = summary?.anomalies?.patient_surge_count || 0;
  
  const anyShortageCount = summary?.resources?.records_with_any_shortage || summary?.optimization?.total_shortage_records || 0;
  const criticalPriorityCount = summary?.optimization?.critical_priority_records || 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 my-6">
      
      {/* 1. Total Hospital Records / Patient Count */}
      <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-100 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Total Operational Records
          </span>
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl">
            <Users className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
            {loading ? "..." : formatNumber(totalRecords)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
            <span className="font-medium text-emerald-600 dark:text-emerald-400">10,956 historical daily records</span>
          </p>
        </div>
      </div>

      {/* 2. Average Daily Patient Volume */}
      <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-100 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Avg Daily Patient Intake
          </span>
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <Activity className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
            {loading ? "..." : "186.9"}
            <span className="text-sm font-normal text-gray-500 ml-1">patients/day</span>
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Across 7 outpatient departments
          </p>
        </div>
      </div>

      {/* 3. Demand Anomalies */}
      <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-100 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Active Demand Anomalies
          </span>
          <div className={`p-2.5 rounded-xl ${anomalyCount > 0 ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400" : "bg-emerald-50 text-emerald-600"}`}>
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
            {loading ? "..." : formatNumber(anomalyCount)}
            <span className="text-xs font-semibold px-2 py-0.5 ml-2 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
              {surgeCount} surges
            </span>
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {criticalAnomalies > 0 ? `${criticalAnomalies} critical severity events` : "IQR residual error threshold tracking"}
          </p>
        </div>
      </div>

      {/* 4. Resource Shortage Alerts */}
      <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-100 dark:border-gray-700/80 shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Resource Alerts
          </span>
          <div className={`p-2.5 rounded-xl ${criticalPriorityCount > 0 ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400" : "bg-blue-50 text-blue-600"}`}>
            <ShieldAlert className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
            {loading ? "..." : formatNumber(anyShortageCount)}
            <span className="text-xs font-semibold px-2 py-0.5 ml-2 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300">
              {criticalPriorityCount} critical
            </span>
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Doctors, beds & OPD room capacity gaps
          </p>
        </div>
      </div>

    </div>
  );
};
