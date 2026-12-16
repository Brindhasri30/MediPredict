import { useState } from "react";
import { Database } from "lucide-react";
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
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="surface-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-blue-100/80 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Daily Hospital Visit &amp; Staffing Logs
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Browse daily clinic patient arrivals, doctor &amp; nurse staffing, bed capacity, and local weather records
            </p>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Dept
            </label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="input-control"
            >
              <option value="All Departments">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-control font-mono py-1.5"
              aria-label="Start date"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-control font-mono py-1.5"
              aria-label="End date"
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
