import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import { mlApi } from "@/api/mlApi";
import type { AnomalyRecord } from "@/types/api";

type TypeFilter = "ALL" | "PATIENT_SURGE" | "PATIENT_DROP";

const PieTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const entry = payload[0];
  return (
    <div className="bg-slate-900/95 text-white border border-slate-700 rounded-xl px-3 py-2 shadow-xl text-xs">
      <span className="font-semibold">{entry.name}: </span>
      <span className="font-bold tabular-nums">{entry.value}</span>
    </div>
  );
};

export default function AnomaliesPage() {
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>("All Departments");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  const [anomalies, setAnomalies] = useState<AnomalyRecord[]>([]);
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

  const fetchAnomalies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const deptParam =
        selectedDept === "All Departments" ? undefined : selectedDept;
      const data = await mlApi.getAnomalies({ department: deptParam });
      setAnomalies(data);
    } catch (err: any) {
      setError(err.message || "Unable to load anomaly detection data.");
    } finally {
      setLoading(false);
    }
  }, [selectedDept]);

  useEffect(() => {
    fetchAnomalies();
  }, [fetchAnomalies]);

  const activeAnomalies = useMemo(
    () => anomalies.filter((a) => a.anomaly_label !== "NORMAL"),
    [anomalies]
  );

  const filteredTableAnomalies = useMemo(() => {
    if (typeFilter === "ALL") return activeAnomalies;
    return activeAnomalies.filter((a) => a.anomaly_label === typeFilter);
  }, [activeAnomalies, typeFilter]);

  const surgeCount = anomalies.filter(
    (a) => a.anomaly_label === "PATIENT_SURGE"
  ).length;
  const dropCount = anomalies.filter(
    (a) => a.anomaly_label === "PATIENT_DROP"
  ).length;
  const normalCount = anomalies.filter(
    (a) => a.anomaly_label === "NORMAL"
  ).length;

  const lowCount = anomalies.filter((a) => a.severity === "LOW").length;
  const medCount = anomalies.filter((a) => a.severity === "MEDIUM").length;
  const highCount = anomalies.filter((a) => a.severity === "HIGH").length;
  const critCount = anomalies.filter((a) => a.severity === "CRITICAL").length;

  const typePieData = [
    { name: "Surge Events", value: surgeCount, color: "#ef4444" },
    { name: "Drop Events", value: dropCount, color: "#f59e0b" },
    { name: "Normal Flow", value: normalCount, color: "#10b981" },
  ];

  const severityPieData = [
    { name: "Low", value: lowCount, color: "#3b82f6" },
    { name: "Medium", value: medCount, color: "#f59e0b" },
    { name: "High", value: highCount, color: "#f97316" },
    { name: "Critical", value: critCount, color: "#ef4444" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-amber-100/80 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Unusual Patient Surges &amp; Drops
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Flags days where actual clinic arrivals sharply exceeded or fell below expected volume
            </p>
          </div>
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

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="surface-card p-4">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
            Total Anomalies
          </span>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
            {activeAnomalies.length}
          </p>
        </div>
        <div className="surface-card p-4">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
            Surge Events
          </span>
          <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
            {surgeCount}
          </p>
        </div>
        <div className="surface-card p-4">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
            Drop Events
          </span>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            {dropCount}
          </p>
        </div>
        <div className="surface-card p-4">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
            High / Critical
          </span>
          <p className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 mt-1 tabular-nums">
            {highCount + critCount}
          </p>
        </div>
        <div className="surface-card p-4 col-span-2 lg:col-span-1">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
            Normal Records
          </span>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {normalCount}
          </p>
        </div>
      </div>

      {/* Anomaly Distribution Donut Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="py-4 px-6 border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-sm font-bold">
              Anomaly Type Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={typePieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {typePieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="py-4 px-6 border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-sm font-bold">
              Anomaly Severity Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {severityPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Anomaly Table */}
      <Card>
        <CardHeader className="py-4 px-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle className="text-sm font-bold">
            Detailed Anomaly Records Log ({filteredTableAnomalies.length} entries)
          </CardTitle>

          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200/70 dark:border-slate-700">
            {(
              [
                { id: "ALL", label: `All (${activeAnomalies.length})` },
                { id: "PATIENT_SURGE", label: `Surges (${surgeCount})` },
                { id: "PATIENT_DROP", label: `Drops (${dropCount})` },
              ] as { id: TypeFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTypeFilter(opt.id);
                  setExpandedRow(null);
                }}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer tabular-nums ${
                  typeFilter === opt.id
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {loading ? (
            <div className="space-y-2.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="p-6 text-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 rounded-xl">
              <p className="text-sm font-semibold">{error}</p>
            </div>
          ) : filteredTableAnomalies.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              No anomalies detected for the selected criteria.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
              <table className="w-full text-xs text-left text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-50/90 dark:bg-slate-800/80 uppercase text-[11px] text-slate-500 dark:text-slate-400 font-bold border-b border-slate-200/80 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-right">Actual</th>
                    <th className="py-3 px-4 text-right">Expected</th>
                    <th className="py-3 px-4 text-right">Residual</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Explanation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 tabular-nums">
                  {filteredTableAnomalies.slice(0, 50).map((a, idx) => {
                    const isExpanded = expandedRow === idx;
                    return (
                      <tr
                        key={`${a.date}-${a.department}-${idx}`}
                        onClick={() => setExpandedRow(isExpanded ? null : idx)}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-mono whitespace-nowrap">
                          {a.date}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {a.department}
                        </td>
                        <td className="py-3 px-4 text-right font-bold">
                          {a.actual_patient_count}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-500">
                          {a.predicted_patient_count}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-extrabold ${
                            a.prediction_error > 0
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {a.prediction_error > 0
                            ? `+${a.prediction_error}`
                            : a.prediction_error}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              a.anomaly_label === "PATIENT_SURGE"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            }`}
                          >
                            {a.anomaly_label.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {a.severity}
                        </td>
                        <td className="py-3 px-4 max-w-sm text-slate-500 dark:text-slate-400">
                          <div className="flex items-start justify-between gap-2">
                            <span className={isExpanded ? "whitespace-normal" : "truncate block max-w-[260px]"}>
                              {a.explanation}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
