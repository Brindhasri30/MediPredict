import { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  SlidersHorizontal,
  Calendar as CalendarIcon,
  RotateCcw,
  CalendarCheck,
  ShieldAlert,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { mlApi } from "@/api/mlApi";
import type {
  DashboardSummary,
  ForecastRecord,
  AnomalyRecord,
  ResourceRecord,
  ResourcePriorityRecord,
} from "@/types/api";

import type { SystemHealth } from "@/hooks/useSystemHealth";
import { SummaryCards } from "@/components/SummaryCards";
import { ForecastSection } from "@/components/ForecastSection";
import { UnifiedForecastPlanner } from "@/components/UnifiedForecastPlanner";
import { AnomalySection } from "@/components/AnomalySection";
import { ResourceSection } from "@/components/ResourceSection";
import { ResourcePrioritySection } from "@/components/ResourcePrioritySection";
import { DepartmentComparisonSection } from "@/components/DepartmentComparisonSection";
import { Button } from "@/components/ui/button";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const { health } = useOutletContext<{ health: SystemHealth }>();

  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>("All Departments");

  // Date filters
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // Summary State
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState<boolean>(true);

  // Forecast State
  const [forecasts, setForecasts] = useState<ForecastRecord[]>([]);
  const [forecastLoading, setForecastLoading] = useState<boolean>(true);
  const [forecastError, setForecastError] = useState<string | null>(null);

  // Anomaly State
  const [anomalies, setAnomalies] = useState<AnomalyRecord[]>([]);
  const [anomalyLoading, setAnomalyLoading] = useState<boolean>(true);
  const [anomalyError, setAnomalyError] = useState<string | null>(null);

  // Resource State
  const [resources, setResources] = useState<ResourceRecord[]>([]);
  const [resourceLoading, setResourceLoading] = useState<boolean>(true);
  const [resourceError, setResourceError] = useState<string | null>(null);

  // Resource Priority State
  const [priorities, setPriorities] = useState<ResourcePriorityRecord[]>([]);
  const [priorityLoading, setPriorityLoading] = useState<boolean>(true);
  const [priorityError, setPriorityError] = useState<string | null>(null);

  useEffect(() => {
    const loadDepts = async () => {
      try {
        const res = await mlApi.getDepartments();
        if (res && res.departments) {
          setDepartments(res.departments);
        }
      } catch (err) {
        console.error("Failed to load departments:", err);
      }
    };
    loadDepts();
  }, []);

  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const data = await mlApi.getDashboardSummary();
      setSummary(data);
    } catch {
      // ignore fallback
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const fetchForecasts = useCallback(async () => {
    setForecastLoading(true);
    setForecastError(null);
    try {
      const deptParam =
        selectedDept === "All Departments" ? undefined : selectedDept;
      const data = await mlApi.getForecast({ department: deptParam });
      setForecasts(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to load forecast data.";
      setForecastError(message);
    } finally {
      setForecastLoading(false);
    }
  }, [selectedDept]);

  const fetchAnomalies = useCallback(async () => {
    setAnomalyLoading(true);
    setAnomalyError(null);
    try {
      const deptParam =
        selectedDept === "All Departments" ? undefined : selectedDept;
      const data = await mlApi.getAnomalies({ department: deptParam });
      setAnomalies(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to load anomaly data.";
      setAnomalyError(message);
    } finally {
      setAnomalyLoading(false);
    }
  }, [selectedDept]);

  const fetchResources = useCallback(async () => {
    setResourceLoading(true);
    setResourceError(null);
    try {
      const deptParam =
        selectedDept === "All Departments" ? undefined : selectedDept;
      const data = await mlApi.getResources({ department: deptParam });
      setResources(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to load resource data.";
      setResourceError(message);
    } finally {
      setResourceLoading(false);
    }
  }, [selectedDept]);

  const fetchPriorities = useCallback(async () => {
    setPriorityLoading(true);
    setPriorityError(null);
    try {
      const deptParam =
        selectedDept === "All Departments" ? undefined : selectedDept;
      const data = await mlApi.getResourcePriority({ department: deptParam });
      setPriorities(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to load priority data.";
      setPriorityError(message);
    } finally {
      setPriorityLoading(false);
    }
  }, [selectedDept]);

  useEffect(() => {
    fetchSummary();
    fetchForecasts();
    fetchAnomalies();
    fetchResources();
    fetchPriorities();
  }, [
    fetchSummary,
    fetchForecasts,
    fetchAnomalies,
    fetchResources,
    fetchPriorities,
  ]);

  const filterByDate = useCallback(
    <T extends { date: string }>(items: T[]) => {
      if (!startDate && !endDate) return items;
      return items.filter((item) => {
        if (startDate && item.date < startDate) return false;
        if (endDate && item.date > endDate) return false;
        return true;
      });
    },
    [startDate, endDate]
  );

  const filteredForecasts = useMemo(
    () => filterByDate(forecasts),
    [forecasts, filterByDate]
  );
  const filteredAnomalies = useMemo(
    () => filterByDate(anomalies),
    [anomalies, filterByDate]
  );
  const filteredResources = useMemo(
    () => filterByDate(resources),
    [resources, filterByDate]
  );
  const filteredPriorities = useMemo(
    () => filterByDate(priorities),
    [priorities, filterByDate]
  );

  const hasActiveFilters =
    selectedDept !== "All Departments" ||
    Boolean(startDate) ||
    Boolean(endDate);

  const resetFilters = () => {
    setSelectedDept("All Departments");
    setStartDate("");
    setEndDate("");
  };

  const scrollToPlanner = () => {
    const el = document.getElementById("shift-planner");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const showOfflineWarning =
    health.overallStatus === "down" || health.overallStatus === "degraded";

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Offline Banner only shown if an underlying service needs attention */}
      {showOfflineWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              Some live forecasting data may be temporarily delayed while hospital services reconnect.
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={health.refresh}>
            Retry
          </Button>
        </div>
      )}

      {/* 1. User-Focused Hero Welcome & Quick Actions */}
      <div className="relative overflow-hidden rounded-2xl border border-indigo-200/70 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-600 via-indigo-600 to-teal-600 text-white p-6 sm:p-7 shadow-md">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-[11px] font-semibold">
              <Sparkles className="h-3 w-3" />
              <span>Daily Outpatient Planning Portal</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {getGreeting()} — prepare your clinics before patient surges arrive
            </h2>
            <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
              Check expected outpatient arrivals, verify whether planned doctors, nurses, and beds are enough, and act on urgent department shortages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              onClick={scrollToPlanner}
              className="bg-white text-indigo-700 hover:bg-indigo-50 shadow-sm font-bold"
            >
              <CalendarCheck className="h-4 w-4" />
              Plan Tomorrow&apos;s Shift
            </Button>
            <Link
              to="/resources"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 py-2 rounded-xl text-sm font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/25 transition-colors"
            >
              <ShieldAlert className="h-4 w-4" />
              Review Shortages
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Top Hospital KPI Cards */}
      <SummaryCards summary={summary} loading={summaryLoading} />

      {/* 3. Department & Date Filter Bar */}
      <div className="surface-card p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-sm font-bold text-slate-800 dark:text-slate-100">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <span>Filter by Clinic &amp; Date</span>
            <p className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
              Narrow charts, alerts, and staffing recommendations to a specific unit
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Clinic
            </label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="input-control"
            >
              <option value="All Departments">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <CalendarIcon className="h-3 w-3 text-slate-400" /> Dates
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-control font-mono text-xs py-1.5"
              aria-label="Start date"
            />
            <span className="text-slate-400 text-xs">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-control font-mono text-xs py-1.5"
              aria-label="End date"
            />
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-8 text-xs text-slate-600 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* 4. Shift & Demand Planner (Primary User Tool) */}
      <div id="shift-planner" className="scroll-mt-20">
        <UnifiedForecastPlanner
          selectedDept={
            selectedDept === "All Departments"
              ? "General Medicine"
              : selectedDept
          }
          departments={departments}
          startDate={startDate || "2026-05-15"}
        />
      </div>

      {/* 5. Expected vs Actual Outpatient Visits Trend */}
      <ForecastSection
        forecasts={filteredForecasts}
        loading={forecastLoading}
        error={forecastError}
        selectedDept={selectedDept}
      />

      {/* 6. Unusual Surges & Staffing Readiness Side-by-Side */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <AnomalySection
          anomalies={filteredAnomalies}
          loading={anomalyLoading}
          error={anomalyError}
          selectedDept={selectedDept}
        />

        <ResourceSection
          resources={filteredResources}
          loading={resourceLoading}
          error={resourceError}
          selectedDept={selectedDept}
        />
      </div>

      {/* 7. Priority Staffing & Bed Actions */}
      <ResourcePrioritySection
        priorities={filteredPriorities}
        loading={priorityLoading}
        error={priorityError}
      />

      {/* 8. Department Volume Comparison */}
      <DepartmentComparisonSection departments={departments} />
    </div>
  );
}
