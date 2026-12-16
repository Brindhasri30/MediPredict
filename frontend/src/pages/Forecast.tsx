import { useState, useEffect, useCallback } from "react";
import { mlApi } from "@/api/mlApi";
import type { ForecastRecord } from "@/types/api";
import { ForecastSection } from "@/components/ForecastSection";
import { UnifiedForecastPlanner } from "@/components/UnifiedForecastPlanner";

export default function ForecastPage() {
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>("All Departments");

  // Forecast state
  const [forecasts, setForecasts] = useState<ForecastRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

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

  const fetchForecasts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const deptParam = selectedDept === "All Departments" ? undefined : selectedDept;
      const data = await mlApi.getForecast({ department: deptParam });
      setForecasts(data);
    } catch (err: any) {
      setError(err.message || "Unable to load forecast data.");
    } finally {
      setLoading(false);
    }
  }, [selectedDept]);

  useEffect(() => {
    fetchForecasts();
  }, [fetchForecasts]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Shift &amp; Demand Forecasting
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track outpatient visit trends, plan upcoming shifts, and check whether staffing &amp; beds are ready
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Department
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
      </div>

      {/* 1. Historical Patient Demand Forecast Section */}
      <ForecastSection
        forecasts={forecasts}
        loading={loading}
        error={error}
        selectedDept={selectedDept}
      />

      {/* 2. Unified Forecast & Scenario Planner with SHAP Explainability */}
      <UnifiedForecastPlanner
        selectedDept={selectedDept === "All Departments" ? "General Medicine" : selectedDept}
        departments={departments}
        startDate="2026-05-15"
      />
    </div>
  );
}

