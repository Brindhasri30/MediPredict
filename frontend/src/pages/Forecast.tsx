import { useState, useEffect, useCallback } from "react";
import { SlidersHorizontal, Calendar as CalendarIcon } from "lucide-react";
import { mlApi } from "@/api/mlApi";
import type { ForecastRecord } from "@/types/api";
import { ForecastSection } from "@/components/ForecastSection";
import { FutureForecastSection } from "@/components/FutureForecastSection";
import { PredictionSection } from "@/components/PredictionSection";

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Patient Demand Forecasting
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Historical outpatient forecast tracking & target-date operational-aware future forecasting
          </p>
        </div>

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
      </div>

      {/* 1. Historical Patient Demand Forecast Section */}
      <ForecastSection
        forecasts={forecasts}
        loading={loading}
        error={error}
        selectedDept={selectedDept}
      />

      {/* 2. Future Patient Forecast Section with SHAP Explainability */}
      <FutureForecastSection
        selectedDept={selectedDept === "All Departments" ? "General Medicine" : selectedDept}
        departments={departments}
      />

      {/* 3. Live Prediction Engine with SHAP Explainability */}
      <PredictionSection
        selectedDept={selectedDept === "All Departments" ? "General Medicine" : selectedDept}
        startDate="2026-05-15"
      />
    </div>
  );
}

