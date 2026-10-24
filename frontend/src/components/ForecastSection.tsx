import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { TrendingUp, Loader2, Info } from "lucide-react";
import type { ForecastRecord } from "@/types/api";

interface ForecastSectionProps {
  forecasts: ForecastRecord[];
  loading: boolean;
  error: string | null;
  selectedDept: string;
}

export const ForecastSection: React.FC<ForecastSectionProps> = ({
  forecasts,
  loading,
  error,
  selectedDept
}) => {
  // Format chart data
  const chartData = forecasts.slice(0, 40).map((f) => ({
    date: f.date,
    Actual: f.actual_patient_count,
    Predicted: f.predicted_patient_count,
    Error: f.prediction_error
  }));

  return (
    <Card className="w-full bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700/80 rounded-2xl overflow-hidden">
      <CardHeader className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 py-4 px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 rounded-xl">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                Patient Demand Forecast
              </CardTitle>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Outpatient patient count predictions vs actual intake for {selectedDept}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3 text-xs">
            <span className="flex items-center text-blue-600 dark:text-blue-400 font-medium">
              <span className="w-3 h-3 bg-blue-600 rounded-full mr-1.5 inline-block"></span> Actual Patients
            </span>
            <span className="flex items-center text-indigo-600 dark:text-indigo-400 font-medium">
              <span className="w-3 h-3 bg-indigo-600 rounded-full mr-1.5 inline-block"></span> Predicted Patients
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Loader2 className="h-8 w-8 animate-spin mb-2 text-indigo-600" />
            <p className="text-sm">Loading forecast data...</p>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900">
            <p className="text-sm font-semibold">Unable to load forecast data.</p>
            <p className="text-xs mt-1 text-rose-500">{error}</p>
          </div>
        ) : chartData.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-sm">
            No forecast records found for the selected department and date range.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 11, fill: "#6b7280" }}
                    tickLine={false}
                  />
                  <YAxis 
                    tick={{ fontSize: 11, fill: "#6b7280" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "#1f2937", 
                      borderColor: "#374151", 
                      borderRadius: "0.75rem",
                      color: "#fff",
                      fontSize: "12px"
                    }} 
                  />
                  <Legend wrapperStyle={{ paddingTop: "10px", fontSize: "12px" }} />
                  <Line 
                    type="monotone" 
                    dataKey="Actual" 
                    stroke="#2563eb" 
                    strokeWidth={2.5} 
                    dot={false}
                    activeDot={{ r: 6 }} 
                  />
                  <Line 
                    type="monotone" 
                    dataKey="Predicted" 
                    stroke="#6366f1" 
                    strokeWidth={2.5} 
                    strokeDasharray="4 4"
                    dot={false}
                    activeDot={{ r: 6 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Footnote Explanation */}
            <div className="flex items-start space-x-2 p-3 bg-indigo-50/60 dark:bg-gray-900/50 rounded-xl border border-indigo-100 dark:border-gray-700 text-xs text-indigo-900 dark:text-indigo-300">
              <Info className="h-4 w-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
              <p>
                Forecasts are generated using historical patient-demand patterns, calendar information, planned hospital resources and weather information.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
