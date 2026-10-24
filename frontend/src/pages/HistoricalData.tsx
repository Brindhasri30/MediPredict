import { useState } from "react";
import { Database, Search, SlidersHorizontal, Calendar as CalendarIcon } from "lucide-react";
import { HistoricalDataSection } from "@/components/HistoricalDataSection";

export default function HistoricalDataPage() {
  const [selectedDept, setSelectedDept] = useState<string>("All Departments");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const departments = [
    "Cardiology",
    "General Medicine",
    "Orthopedics",
    "Pediatrics",
    "Neurology",
    "Ent",
    "Dermatology"
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Database className="h-6 w-6 text-blue-600" />
            Historical Hospital Operational Records (PostgreSQL Database)
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Paginated hospital daily records containing patient intake, doctor staffing, beds, weather & calendar attributes
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2">
            <label className="text-xs font-semibold text-gray-500 uppercase">Dept:</label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="text-xs sm:text-sm border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All Departments">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-gray-200 dark:border-gray-600 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-700"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-gray-200 dark:border-gray-600 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-700"
            />
          </div>
        </div>
      </div>

      {/* Paginated Historical Data Component */}
      <HistoricalDataSection
        selectedDept={selectedDept}
        startDate={startDate}
        endDate={endDate}
      />
    </div>
  );
}
