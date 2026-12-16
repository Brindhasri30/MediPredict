import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Layers, ArrowRight } from "lucide-react";
import { DepartmentComparisonSection } from "@/components/DepartmentComparisonSection";
import { mlApi } from "@/api/mlApi";

interface DeptStats {
  name: string;
  avgDaily: number;
  maxDaily: number;
  minDaily: number;
  totalVolume: number;
  resourceStatus: "CRITICAL" | "SHORTAGE" | "ADEQUATE";
  anomalyRate: string;
}

type StatusFilter = "ALL" | "CRITICAL" | "SHORTAGE" | "ADEQUATE";

const DEPT_METRICS: DeptStats[] = [
  { name: "General Medicine", avgDaily: 345, maxDaily: 757, minDaily: 110, totalVolume: 539925, resourceStatus: "SHORTAGE", anomalyRate: "12.4%" },
  { name: "Pediatrics", avgDaily: 185, maxDaily: 480, minDaily: 45, totalVolume: 289525, resourceStatus: "ADEQUATE", anomalyRate: "6.8%" },
  { name: "Orthopedics", avgDaily: 152, maxDaily: 395, minDaily: 35, totalVolume: 237880, resourceStatus: "SHORTAGE", anomalyRate: "8.2%" },
  { name: "Ent", avgDaily: 128, maxDaily: 320, minDaily: 25, totalVolume: 200320, resourceStatus: "ADEQUATE", anomalyRate: "5.1%" },
  { name: "Dermatology", avgDaily: 115, maxDaily: 290, minDaily: 20, totalVolume: 179975, resourceStatus: "ADEQUATE", anomalyRate: "4.3%" },
  { name: "Cardiology", avgDaily: 96, maxDaily: 245, minDaily: 18, totalVolume: 150240, resourceStatus: "CRITICAL", anomalyRate: "14.2%" },
  { name: "Neurology", avgDaily: 88, maxDaily: 220, minDaily: 15, totalVolume: 137720, resourceStatus: "CRITICAL", anomalyRate: "15.1%" },
];

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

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

  const filteredDepts = useMemo(() => {
    if (statusFilter === "ALL") return DEPT_METRICS;
    return DEPT_METRICS.filter((d) => d.resourceStatus === statusFilter);
  }, [statusFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-purple-100/80 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Department-Wise Outpatient Analytics
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Comparative throughput, peak demand, anomaly rates &amp; capacity statuses across 7 clinical units
            </p>
          </div>
        </div>

        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200/70 dark:border-slate-700">
          {(["ALL", "CRITICAL", "SHORTAGE", "ADEQUATE"] as StatusFilter[]).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                statusFilter === status
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Department Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDepts.map((dept) => {
          const loadPct = Math.round((dept.avgDaily / dept.maxDaily) * 100);
          return (
            <div
              key={dept.name}
              className="surface-card p-5 hover:border-purple-300/80 dark:hover:border-purple-800 hover:shadow-md transition-all space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      {dept.name}
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                      {dept.totalVolume.toLocaleString()} cumulative visits
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      dept.resourceStatus === "CRITICAL"
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                        : dept.resourceStatus === "SHORTAGE"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    }`}
                  >
                    {dept.resourceStatus}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                      Avg Daily Intake
                    </span>
                    <span className="font-extrabold text-lg text-slate-900 dark:text-white tabular-nums">
                      {dept.avgDaily}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                      Peak Demand
                    </span>
                    <span className="font-extrabold text-lg text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {dept.maxDaily}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                      Min Daily
                    </span>
                    <span className="font-bold text-sm text-slate-700 dark:text-slate-300 tabular-nums">
                      {dept.minDaily}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                      Anomaly Rate
                    </span>
                    <span className="font-bold text-sm text-amber-600 dark:text-amber-400 tabular-nums">
                      {dept.anomalyRate}
                    </span>
                  </div>
                </div>

                {/* Avg vs Peak Ratio Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Avg / Peak Ratio</span>
                    <span className="font-bold tabular-nums">{loadPct}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
                      style={{ width: `${loadPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <Link
                to="/forecast"
                className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 group"
              >
                <span>Open unit forecast</span>
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
          );
        })}
      </div>

      {/* Department Demand Comparison Bar Chart */}
      <DepartmentComparisonSection departments={departments} />
    </div>
  );
}
