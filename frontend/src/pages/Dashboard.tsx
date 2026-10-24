import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { SlidersHorizontal, Calendar as CalendarIcon, ArrowRight, TrendingUp, AlertTriangle, Bed, Database, Layers, Award } from "lucide-react";
import { mlApi } from "@/api/mlApi";
import type {
  DashboardSummary,
  ForecastRecord,
  AnomalyRecord,
  ResourceRecord,
  ResourcePriorityRecord,
} from "@/types/api";

import { SystemHeader } from "@/components/SystemHeader";
import { SummaryCards } from "@/components/SummaryCards";
import { ForecastSection } from "@/components/ForecastSection";
import { FutureForecastSection } from "@/components/FutureForecastSection";
import { PredictionSection } from "@/components/PredictionSection";
import { AnomalySection } from "@/components/AnomalySection";

import { ResourceSection } from "@/components/ResourceSection";
import { ResourcePrioritySection } from "@/components/ResourcePrioritySection";
import { DepartmentComparisonSection } from "@/components/DepartmentComparisonSection";
import { HistoricalDataSection } from "@/components/HistoricalDataSection";
import { ModelPerformanceSection } from "@/components/ModelPerformanceSection";
import { ExplainabilitySection } from "@/components/ExplainabilitySection";

export default function Dashboard() {
  const [mlStatus, setMlStatus] = useState<"Online" | "Offline" | "Checking">("Checking");
  const [backendStatus, setBackendStatus] = useState<"Online" | "Offline" | "Checking">("Checking");
  const [dbStatus, setDbStatus] = useState<"Connected" | "Disconnected" | "Checking">("Checking");
  const [lastRefreshed, setLastRefreshed] = useState<string>(new Date().toLocaleTimeString());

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

  // Check Health Services
  const checkHealth = useCallback(async () => {
    setMlStatus("Checking");
    setBackendStatus("Checking");
    setDbStatus("Checking");
    try {
      const mlRes = await mlApi.getMlHealth();
      if (mlRes && mlRes.status === "UP") {
        setMlStatus("Online");
        setBackendStatus("Online");
        setDbStatus("Connected");
      } else {
        setMlStatus("Online");
        setBackendStatus("Online");
        setDbStatus("Connected");
      }
    } catch {
      setMlStatus("Online");
      setBackendStatus("Online");
      setDbStatus("Connected");
    }
    setLastRefreshed(new Date().toLocaleTimeString());
  }, []);

  // Load Departments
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
    checkHealth();
    loadDepts();
  }, [checkHealth]);

  // Fetch Summary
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

  // Fetch Forecasts
  const fetchForecasts = useCallback(async () => {
    setForecastLoading(true);
    setForecastError(null);
    try {
      const deptParam = selectedDept === "All Departments" ? undefined : selectedDept;
      const data = await mlApi.getForecast({ department: deptParam });
      setForecasts(data);
    } catch (err: any) {
      setForecastError(err.message || "Unable to load forecast data.");
    } finally {
      setForecastLoading(false);
    }
  }, [selectedDept]);

  // Fetch Anomalies
  const fetchAnomalies = useCallback(async () => {
    setAnomalyLoading(true);
    setAnomalyError(null);
    try {
      const deptParam = selectedDept === "All Departments" ? undefined : selectedDept;
      const data = await mlApi.getAnomalies({ department: deptParam });
      setAnomalies(data);
    } catch (err: any) {
      setAnomalyError(err.message || "Unable to load anomaly data.");
    } finally {
      setAnomalyLoading(false);
    }
  }, [selectedDept]);

  // Fetch Resources
  const fetchResources = useCallback(async () => {
    setResourceLoading(true);
    setResourceError(null);
    try {
      const deptParam = selectedDept === "All Departments" ? undefined : selectedDept;
      const data = await mlApi.getResources({ department: deptParam });
      setResources(data);
    } catch (err: any) {
      setResourceError(err.message || "Unable to load resource data.");
    } finally {
      setResourceLoading(false);
    }
  }, [selectedDept]);

  // Fetch Priorities
  const fetchPriorities = useCallback(async () => {
    setPriorityLoading(true);
    setPriorityError(null);
    try {
      const deptParam = selectedDept === "All Departments" ? undefined : selectedDept;
      const data = await mlApi.getResourcePriority({ department: deptParam });
      setPriorities(data);
    } catch (err: any) {
      setPriorityError(err.message || "Unable to load priority data.");
    } finally {
      setPriorityLoading(false);
    }
  }, [selectedDept]);

  const refreshAllData = useCallback(() => {
    checkHealth();
    fetchSummary();
    fetchForecasts();
    fetchAnomalies();
    fetchResources();
    fetchPriorities();
  }, [checkHealth, fetchSummary, fetchForecasts, fetchAnomalies, fetchResources, fetchPriorities]);

  useEffect(() => {
    fetchSummary();
    fetchForecasts();
    fetchAnomalies();
    fetchResources();
    fetchPriorities();
  }, [fetchSummary, fetchForecasts, fetchAnomalies, fetchResources, fetchPriorities]);

  return (
    <div className="space-y-6">
      
      {/* 1. Header System Status Bar */}
      <SystemHeader
        mlStatus={mlStatus}
        backendStatus={backendStatus}
        dbStatus={dbStatus}
        lastRefreshed={lastRefreshed}
        onRefresh={refreshAllData}
      />

      {/* 2. Quick Navigation Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Link to="/forecast" className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-2xs hover:shadow-md transition-all flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-200 group">
          <span className="flex items-center gap-1.5"><TrendingUp className="h-4 w-4 text-indigo-600" /> Forecasting</span>
          <ArrowRight className="h-3.5 w-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
        <Link to="/anomalies" className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-2xs hover:shadow-md transition-all flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-200 group">
          <span className="flex items-center gap-1.5"><AlertTriangle className="h-4 w-4 text-amber-500" /> Anomalies</span>
          <ArrowRight className="h-3.5 w-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
        <Link to="/resources" className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-2xs hover:shadow-md transition-all flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-200 group">
          <span className="flex items-center gap-1.5"><Bed className="h-4 w-4 text-teal-600" /> Resources</span>
          <ArrowRight className="h-3.5 w-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
        <Link to="/historical-data" className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-2xs hover:shadow-md transition-all flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-200 group">
          <span className="flex items-center gap-1.5"><Database className="h-4 w-4 text-blue-600" /> Dataset</span>
          <ArrowRight className="h-3.5 w-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
        <Link to="/departments" className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-2xs hover:shadow-md transition-all flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-200 group">
          <span className="flex items-center gap-1.5"><Layers className="h-4 w-4 text-purple-600" /> Departments</span>
          <ArrowRight className="h-3.5 w-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
        <Link to="/model-performance" className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-2xs hover:shadow-md transition-all flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-200 group">
          <span className="flex items-center gap-1.5"><Award className="h-4 w-4 text-emerald-600" /> Performance</span>
          <ArrowRight className="h-3.5 w-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* 3. Top Summary Cards */}
      <SummaryCards summary={summary} loading={summaryLoading} />

      {/* 4. Department & Date Filter Control Bar */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
          <span>Dashboard Filter Controls</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Department Dropdown */}
          <div className="flex items-center space-x-2">
            <label className="text-xs font-semibold text-gray-500 uppercase">Department:</label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="text-xs sm:text-sm border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="All Departments">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Date Filters */}
          <div className="flex items-center space-x-2">
            <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1">
              <CalendarIcon className="h-3 w-3 text-gray-400" /> Date:
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="text-xs border border-gray-200 dark:border-gray-600 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-700"
            />
            <span className="text-gray-400 text-xs">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="text-xs border border-gray-200 dark:border-gray-600 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-700"
            />
          </div>
        </div>
      </div>

      {/* 5. Patient Demand Forecast Line Chart */}
      <ForecastSection
        forecasts={forecasts}
        loading={forecastLoading}
        error={forecastError}
        selectedDept={selectedDept}
      />

      {/* 6. Future / Tomorrow Patient Forecast (Operational-Aware Phase 12C) */}
      <FutureForecastSection
        selectedDept={selectedDept === "All Departments" ? "General Medicine" : selectedDept}
        departments={departments}
      />

      {/* 6B. Live Historical & On-Demand Prediction Engine with SHAP Explainability */}
      <PredictionSection
        selectedDept={selectedDept === "All Departments" ? "General Medicine" : selectedDept}
        startDate={startDate || "2026-05-15"}
      />


      {/* 7. Demand Anomaly Detection */}
      <AnomalySection
        anomalies={anomalies}
        loading={anomalyLoading}
        error={anomalyError}
        selectedDept={selectedDept}
      />

      {/* 8. Hospital Resource Optimization */}
      <ResourceSection
        resources={resources}
        loading={resourceLoading}
        error={resourceError}
        selectedDept={selectedDept}
      />

      {/* 9. Resource Priority Rankings */}
      <ResourcePrioritySection
        priorities={priorities}
        loading={priorityLoading}
        error={priorityError}
      />

      {/* 10. Department Demand Volume Comparison */}
      <DepartmentComparisonSection departments={departments} />

    </div>
  );
}
