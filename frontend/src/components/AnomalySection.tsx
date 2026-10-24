import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import { AlertTriangle, ShieldAlert, Loader2, Info } from "lucide-react";
import type { AnomalyRecord } from "@/types/api";

interface AnomalySectionProps {
  anomalies: AnomalyRecord[];
  loading: boolean;
  error: string | null;
  selectedDept: string;
}

export const AnomalySection: React.FC<AnomalySectionProps> = ({
  anomalies,
  loading,
  error,
  selectedDept
}) => {
  const [selectedAnomaly, setSelectedAnomaly] = useState<AnomalyRecord | null>(null);

  const filterAnomalies = anomalies.filter(a => a.anomaly_label !== "NORMAL").slice(0, 30);
  const surgeCount = anomalies.filter(a => a.anomaly_label === "PATIENT_SURGE").length;
  const dropCount = anomalies.filter(a => a.anomaly_label === "PATIENT_DROP").length;

  const chartData = filterAnomalies.map(a => ({
    date: a.date,
    department: a.department,
    label: a.anomaly_label,
    error: a.prediction_error,
    absError: a.absolute_error,
    actual: a.actual_patient_count,
    predicted: a.predicted_patient_count,
    severity: a.severity,
    explanation: a.explanation,
    raw: a
  }));

  return (
    <Card className="w-full bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700/80 rounded-2xl overflow-hidden mt-6">
      <CardHeader className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 py-4 px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 rounded-xl">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                Demand Anomaly Detection
              </CardTitle>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Identify unusual patient-demand patterns for {selectedDept}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 font-medium">
              PATIENT SURGE ({surgeCount})
            </span>
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-medium">
              PATIENT DROP ({dropCount})
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Loader2 className="h-8 w-8 animate-spin mb-2 text-amber-600" />
            <p className="text-sm">Loading anomaly detection data...</p>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900">
            <p className="text-sm font-semibold">Unable to load anomaly data.</p>
            <p className="text-xs mt-1 text-rose-500">{error}</p>
          </div>
        ) : filterAnomalies.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-sm">
            No active patient demand anomalies detected for the selected period.
          </div>
        ) : (
          <div className="space-y-6">
            {/* Anomaly Bar / Timeline Chart */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#6b7280" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1f2937",
                      borderColor: "#374151",
                      borderRadius: "0.75rem",
                      color: "#fff",
                      fontSize: "12px"
                    }}
                  />
                  <Bar 
                    dataKey="absError" 
                    name="Absolute Residual Error"
                    onClick={(entry) => setSelectedAnomaly(entry.raw)}
                    className="cursor-pointer"
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.label === "PATIENT_SURGE" ? "#ef4444" : "#f59e0b"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Selected Anomaly Detail Card */}
            {selectedAnomaly ? (
              <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-gray-500">Selected Anomaly Inspector</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    selectedAnomaly.anomaly_label === "PATIENT_SURGE" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                  }`}>
                    {selectedAnomaly.anomaly_label.replace("_", " ")} ({selectedAnomaly.severity})
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div><span className="text-gray-500">Date:</span> <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedAnomaly.date}</span></div>
                  <div><span className="text-gray-500">Department:</span> <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedAnomaly.department}</span></div>
                  <div><span className="text-gray-500">Observed:</span> <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedAnomaly.actual_patient_count}</span></div>
                  <div><span className="text-gray-500">Expected:</span> <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedAnomaly.predicted_patient_count}</span></div>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 italic pt-1 border-t border-gray-200 dark:border-gray-700">
                  "{selectedAnomaly.explanation}"
                </p>
              </div>
            ) : (
              <div className="p-3 bg-amber-50/60 dark:bg-gray-900/50 rounded-xl border border-amber-100 dark:border-gray-700 text-xs text-amber-900 dark:text-amber-300 flex items-center space-x-2">
                <Info className="h-4 w-4 text-amber-600 flex-shrink-0" />
                <p>Click on any bar in the chart above to inspect detailed anomaly cause explanations.</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
