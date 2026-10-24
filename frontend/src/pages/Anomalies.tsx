import { useState, useEffect, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { AlertTriangle, ShieldAlert, Loader2, Info } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { mlApi } from "@/api/mlApi";
import type { AnomalyRecord } from "@/types/api";

export default function AnomaliesPage() {
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>("All Departments");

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
      const deptParam = selectedDept === "All Departments" ? undefined : selectedDept;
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

  const activeAnomalies = anomalies.filter(a => a.anomaly_label !== "NORMAL");
  const surgeCount = anomalies.filter(a => a.anomaly_label === "PATIENT_SURGE").length;
  const dropCount = anomalies.filter(a => a.anomaly_label === "PATIENT_DROP").length;
  const normalCount = anomalies.filter(a => a.anomaly_label === "NORMAL").length;

  const lowCount = anomalies.filter(a => a.severity === "LOW").length;
  const medCount = anomalies.filter(a => a.severity === "MEDIUM").length;
  const highCount = anomalies.filter(a => a.severity === "HIGH").length;
  const critCount = anomalies.filter(a => a.severity === "CRITICAL").length;

  const typePieData = [
    { name: "Surge Events", value: surgeCount, color: "#ef4444" },
    { name: "Drop Events", value: dropCount, color: "#f59e0b" },
    { name: "Normal Flow", value: normalCount, color: "#10b981" }
  ];

  const severityPieData = [
    { name: "Low", value: lowCount, color: "#3b82f6" },
    { name: "Medium", value: medCount, color: "#f59e0b" },
    { name: "High", value: "#f97316", color: "#f97316" },
    { name: "Critical", value: critCount, color: "#ef4444" }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <AlertTriangle className="h-6 w-6 text-amber-500" />
            Demand Anomaly Detection
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Detecting unusual patient surges and drops via IQR residual error thresholding
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <label className="text-xs font-semibold text-gray-500 uppercase">Department:</label>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="text-xs sm:text-sm border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-amber-500"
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
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-xs text-gray-500 uppercase font-semibold">Total Anomalies</span>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{activeAnomalies.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-xs text-gray-500 uppercase font-semibold">Surge Events</span>
          <p className="text-2xl font-bold text-rose-600 mt-1">{surgeCount}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-xs text-gray-500 uppercase font-semibold">Drop Events</span>
          <p className="text-2xl font-bold text-amber-600 mt-1">{dropCount}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-xs text-gray-500 uppercase font-semibold">High / Critical</span>
          <p className="text-2xl font-bold text-purple-600 mt-1">{highCount + critCount}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-xs col-span-2 lg:col-span-1">
          <span className="text-xs text-gray-500 uppercase font-semibold">Normal Records</span>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{normalCount}</p>
        </div>
      </div>

      {/* Anomaly Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Type Distribution */}
        <Card className="bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700">
          <CardHeader className="py-4 px-6 border-b border-gray-100 dark:border-gray-700">
            <CardTitle className="text-sm font-bold text-gray-800 dark:text-gray-200">
              Anomaly Type Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={typePieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                    {typePieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Severity Distribution */}
        <Card className="bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700">
          <CardHeader className="py-4 px-6 border-b border-gray-100 dark:border-gray-700">
            <CardTitle className="text-sm font-bold text-gray-800 dark:text-gray-200">
              Anomaly Severity Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={severityPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                    {severityPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Anomaly Table */}
      <Card className="bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700">
        <CardHeader className="py-4 px-6 border-b border-gray-100 dark:border-gray-700">
          <CardTitle className="text-sm font-bold text-gray-800 dark:text-gray-200">
            Detailed Anomaly Records Log ({activeAnomalies.length} entries)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <Loader2 className="h-8 w-8 animate-spin mb-2 text-amber-600" />
              <p className="text-sm">Loading anomaly records...</p>
            </div>
          ) : error ? (
            <div className="p-6 text-center text-rose-600 bg-rose-50 rounded-xl">
              <p className="text-sm font-semibold">{error}</p>
            </div>
          ) : activeAnomalies.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">
              No anomalies detected for the selected criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-gray-600 dark:text-gray-300">
                <thead className="bg-gray-50 dark:bg-gray-700/50 uppercase text-gray-500 font-semibold border-b border-gray-100 dark:border-gray-700">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-right">Actual</th>
                    <th className="py-3 px-4 text-right">Expected</th>
                    <th className="py-3 px-4 text-right">Difference</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Explanation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                  {activeAnomalies.slice(0, 50).map((a, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                      <td className="py-3 px-4 font-medium">{a.date}</td>
                      <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">{a.department}</td>
                      <td className="py-3 px-4 text-right font-semibold">{a.actual_patient_count}</td>
                      <td className="py-3 px-4 text-right text-gray-500">{a.predicted_patient_count}</td>
                      <td className={`py-3 px-4 text-right font-bold ${a.prediction_error > 0 ? "text-rose-600" : "text-amber-600"}`}>
                        {a.prediction_error > 0 ? `+${a.prediction_error}` : a.prediction_error}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          a.anomaly_label === "PATIENT_SURGE" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"
                        }`}>
                          {a.anomaly_label.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">{a.severity}</td>
                      <td className="py-3 px-4 max-w-xs truncate text-gray-500 italic">{a.explanation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
