import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { AlertTriangle, Info, X } from "lucide-react";
import type { AnomalyRecord } from "@/types/api";

interface AnomalySectionProps {
  anomalies: AnomalyRecord[];
  loading: boolean;
  error: string | null;
  selectedDept: string;
}

const AnomalyTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  const isSurge = item.label === "PATIENT_SURGE";

  return (
    <div className="bg-slate-900/95 text-white border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1.5 max-w-xs">
      <div className="flex items-center justify-between gap-3 border-b border-slate-700/70 pb-1">
        <span className="font-mono font-semibold">{item.date}</span>
        <span
          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
            isSurge ? "bg-rose-500/20 text-rose-300" : "bg-amber-500/20 text-amber-300"
          }`}
        >
          {item.label.replace("_", " ")}
        </span>
      </div>
      <div className="text-slate-300 font-medium">{item.department}</div>
      <div className="flex justify-between gap-4">
        <span className="text-slate-400">Observed / Expected</span>
        <span className="font-bold tabular-nums">
          {item.actual} / {item.predicted}
        </span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-slate-400">Abs Residual</span>
        <span className="font-bold text-amber-300 tabular-nums">{item.absError} pts</span>
      </div>
      <div className="text-[10px] text-slate-400 pt-0.5">Click bar to inspect details</div>
    </div>
  );
};

export const AnomalySection: React.FC<AnomalySectionProps> = ({
  anomalies,
  loading,
  error,
  selectedDept,
}) => {
  const [selectedAnomaly, setSelectedAnomaly] = useState<AnomalyRecord | null>(null);

  const filterAnomalies = anomalies
    .filter((a) => a.anomaly_label !== "NORMAL")
    .slice(0, 30);
  const surgeCount = anomalies.filter(
    (a) => a.anomaly_label === "PATIENT_SURGE"
  ).length;
  const dropCount = anomalies.filter(
    (a) => a.anomaly_label === "PATIENT_DROP"
  ).length;

  const chartData = filterAnomalies.map((a) => ({
    date: a.date,
    department: a.department,
    label: a.anomaly_label,
    error: a.prediction_error,
    absError: a.absolute_error,
    actual: a.actual_patient_count,
    predicted: a.predicted_patient_count,
    severity: a.severity,
    explanation: a.explanation,
    raw: a,
  }));

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 py-4 px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-amber-100/80 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 rounded-xl">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg font-bold">
                Unusual Surge &amp; Drop Alerts
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Days with sharp patient spikes or drops for{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {selectedDept}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-bold tabular-nums">
            <span className="px-2.5 py-1 rounded-full bg-rose-100/90 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60">
              SURGES ({surgeCount})
            </span>
            <span className="px-2.5 py-1 rounded-full bg-amber-100/90 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
              DROPS ({dropCount})
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {loading ? (
          <div className="h-64 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
        ) : error ? (
          <div className="p-6 text-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900">
            <p className="text-sm font-semibold">Unable to load anomaly data.</p>
            <p className="text-xs mt-1 opacity-80">{error}</p>
          </div>
        ) : filterAnomalies.length === 0 ? (
          <div className="py-16 text-center text-slate-400 dark:text-slate-500 text-sm">
            No active patient demand anomalies detected for the selected period.
          </div>
        ) : (
          <div className="space-y-5">
            {/* Anomaly Bar Chart */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#94a3b8"
                    strokeOpacity={0.2}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={20}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<AnomalyTooltip />} cursor={{ fill: "rgba(148,163,184,0.12)" }} />
                  <Bar
                    dataKey="absError"
                    name="Absolute Residual Error"
                    radius={[6, 6, 0, 0]}
                    onClick={(_entry, index) => {
                      const record = chartData[index]?.raw;
                      if (record) setSelectedAnomaly(record);
                    }}
                    className="cursor-pointer"
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.label === "PATIENT_SURGE" ? "#ef4444" : "#f59e0b"
                        }
                        fillOpacity={
                          selectedAnomaly &&
                          selectedAnomaly.date === entry.date &&
                          selectedAnomaly.department === entry.department
                            ? 1
                            : 0.85
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Selected Anomaly Detail Card */}
            {selectedAnomaly ? (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3 animate-slide-down">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Anomaly Inspector
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        selectedAnomaly.anomaly_label === "PATIENT_SURGE"
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                          : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {selectedAnomaly.anomaly_label.replace("_", " ")} ·{" "}
                      {selectedAnomaly.severity}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedAnomaly(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    aria-label="Close inspector"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Date</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                      {selectedAnomaly.date}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Department</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {selectedAnomaly.department}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Observed</span>
                    <span className="font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                      {selectedAnomaly.actual_patient_count} pts
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Expected</span>
                    <span className="font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {selectedAnomaly.predicted_patient_count} pts
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-200/80 dark:border-slate-700">
                  {selectedAnomaly.explanation}
                </p>
              </div>
            ) : (
              <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/20 rounded-xl border border-amber-200/70 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-300 flex items-center gap-2">
                <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <p>Click any bar in the chart above to view what caused that patient surge or drop.</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
