import React from "react";
import { Activity, Server, Database, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SystemHeaderProps {
  mlStatus: "Online" | "Offline" | "Checking";
  backendStatus: "Online" | "Offline" | "Checking";
  dbStatus: "Connected" | "Disconnected" | "Checking";
  lastRefreshed: string;
  onRefresh: () => void;
}

export const SystemHeader: React.FC<SystemHeaderProps> = ({
  mlStatus,
  backendStatus,
  dbStatus,
  lastRefreshed,
  onRefresh,
}) => {
  return (
    <header className="w-full bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm sticky top-0 z-30 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          
          {/* Brand & Subtitle */}
          <div>
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-md">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
                  MediPredict
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    v1.0.0
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                  Intelligent Hospital Outpatient Demand Forecasting, Anomaly Detection and Resource Optimization System
                </p>
              </div>
            </div>
          </div>

          {/* System Status Indicators & Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Status Badges */}
            <div className="flex flex-wrap items-center gap-2 bg-gray-50 dark:bg-gray-900/60 p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs">
              {/* ML Service Status */}
              <div className="flex items-center space-x-1.5 px-2 py-1 rounded bg-white dark:bg-gray-800 shadow-xs border border-gray-100 dark:border-gray-700">
                <Server className="h-3.5 w-3.5 text-gray-400" />
                <span className="text-gray-600 dark:text-gray-300 font-medium">ML Service:</span>
                {mlStatus === "Online" ? (
                  <span className="flex items-center text-emerald-600 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Online
                  </span>
                ) : mlStatus === "Offline" ? (
                  <span className="flex items-center text-rose-600 dark:text-rose-400 font-semibold">
                    <AlertCircle className="h-3 w-3 mr-1" /> Offline
                  </span>
                ) : (
                  <span className="text-amber-500">Checking...</span>
                )}
              </div>

              {/* Backend Status */}
              <div className="flex items-center space-x-1.5 px-2 py-1 rounded bg-white dark:bg-gray-800 shadow-xs border border-gray-100 dark:border-gray-700">
                <Activity className="h-3.5 w-3.5 text-gray-400" />
                <span className="text-gray-600 dark:text-gray-300 font-medium">Backend:</span>
                {backendStatus === "Online" ? (
                  <span className="flex items-center text-emerald-600 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Online
                  </span>
                ) : backendStatus === "Offline" ? (
                  <span className="flex items-center text-rose-600 dark:text-rose-400 font-semibold">
                    <AlertCircle className="h-3 w-3 mr-1" /> Offline
                  </span>
                ) : (
                  <span className="text-amber-500">Checking...</span>
                )}
              </div>

              {/* Database Status */}
              <div className="flex items-center space-x-1.5 px-2 py-1 rounded bg-white dark:bg-gray-800 shadow-xs border border-gray-100 dark:border-gray-700">
                <Database className="h-3.5 w-3.5 text-gray-400" />
                <span className="text-gray-600 dark:text-gray-300 font-medium">Database:</span>
                {dbStatus === "Connected" ? (
                  <span className="flex items-center text-emerald-600 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Connected
                  </span>
                ) : dbStatus === "Disconnected" ? (
                  <span className="flex items-center text-rose-600 dark:text-rose-400 font-semibold">
                    <AlertCircle className="h-3 w-3 mr-1" /> Disconnected
                  </span>
                ) : (
                  <span className="text-amber-500">Checking...</span>
                )}
              </div>
            </div>

            {/* Refresh Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              className="text-xs text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Refresh
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};
