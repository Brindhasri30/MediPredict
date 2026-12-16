import React, { useState, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { TrendingUp, Info } from "lucide-react";
import type { ForecastRecord } from "@/types/api";

interface ForecastSectionProps {
  forecasts: ForecastRecord[];
  loading: boolean;
  error: string | null;
  selectedDept: string;
}

type RangeOption = "14" | "30" | "60" | "all";

interface ChartPoint {
  date: string;
  Actual: number;
  Predicted: number;
  Error: number;
  department: string;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0]?.payload as ChartPoint | undefined;
  if (!point) return null;
  const diff = point.Actual - point.Predicted;

  return (
    <div className="bg-slate-900/95 text-white border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1.5 backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 border-b border-slate-700/70 pb-1">
        <span className="font-mono font-semibold text-slate-200">{label}</span>
        {point.department && (
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
            {point.department}
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-1.5 text-blue-300">
          <span className="h-2 w-2 rounded-full bg-blue-500" /> Actual
        </span>
        <span className="font-bold tabular-nums">{point.Actual} pts</span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-1.5 text-indigo-300">
          <span className="h-2 w-2 rounded-full bg-indigo-400" /> Predicted
        </span>
        <span className="font-bold tabular-nums">{point.Predicted} pts</span>
      </div>
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-800">
        <span className="text-slate-400">Residual</span>
        <span
          className={`font-bold font-mono tabular-nums ${
            Math.abs(diff) <= 10
              ? "text-emerald-400"
              : diff > 0
              ? "text-amber-400"
              : "text-cyan-400"
          }`}
        >
          {diff >= 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)}
        </span>
      </div>
    </div>
  );
};

export const ForecastSection: React.FC<ForecastSectionProps> = ({
  forecasts,
  loading,
  error,
  selectedDept,
}) => {
  const [range, setRange] = useState<RangeOption>("30");

  const chartData = useMemo(() => {
    const sliceLimit = range === "all" ? forecasts.length : Number(range);
    return forecasts.slice(0, sliceLimit).map((f) => ({
      date: f.date,
      Actual: f.actual_patient_count,
      Predicted: f.predicted_patient_count,
      Error: f.prediction_error,
      department: f.department,
    }));
  }, [forecasts, range]);

  const stats = useMemo(() => {
    if (chartData.length === 0) return null;
    const totalActual = chartData.reduce((s, d) => s + d.Actual, 0);
    const totalAbsErr = chartData.reduce(
      (s, d) => s + Math.abs(d.Actual - d.Predicted),
      0
    );
    const peak = Math.max(...chartData.map((d) => d.Actual));
    return {
      count: chartData.length,
      avgActual: (totalActual / chartData.length).toFixed(1),
      mae: (totalAbsErr / chartData.length).toFixed(2),
      peak,
    };
  }, [chartData]);

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 py-4 px-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-100/80 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 rounded-xl">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg font-bold">
                Expected vs Actual Outpatient Visits
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily recorded arrivals compared against expected volume for{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {selectedDept}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Legend pills */}
            <div className="flex items-center gap-3 text-xs mr-1">
              <span className="flex items-center text-blue-600 dark:text-blue-400 font-semibold">
                <span className="w-2.5 h-2.5 bg-blue-600 rounded-full mr-1.5 inline-block" />
                Actual
              </span>
              <span className="flex items-center text-indigo-600 dark:text-indigo-400 font-semibold">
                <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full mr-1.5 inline-block" />
                Predicted
              </span>
            </div>

            {/* Range switcher */}
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200/70 dark:border-slate-700">
              {(
                [
                  { id: "14", label: "14D" },
                  { id: "30", label: "30D" },
                  { id: "60", label: "60D" },
                  { id: "all", label: "All" },
                ] as { id: RangeOption; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    range === opt.id
                      ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {loading ? (
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70 animate-pulse"
                />
              ))}
            </div>
            <div className="h-72 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900">
            <p className="text-sm font-semibold">Unable to load forecast data.</p>
            <p className="text-xs mt-1 opacity-80">{error}</p>
          </div>
        ) : chartData.length === 0 ? (
          <div className="py-16 text-center text-slate-400 dark:text-slate-500 text-sm">
            No forecast records found for the selected department and date range.
          </div>
        ) : (
          <div className="space-y-5">
            {/* Inline Summary Strip */}
            {stats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Points Shown
                  </span>
                  <span className="text-base font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">
                    {stats.count}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Avg Actual
                  </span>
                  <span className="text-base font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
                    {stats.avgActual} <span className="text-[11px] font-medium text-slate-400">pts</span>
                  </span>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Avg Variance
                  </span>
                  <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    ±{stats.mae} <span className="text-[11px] font-medium text-slate-400">pts</span>
                  </span>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Peak Intake
                  </span>
                  <span className="text-base font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {stats.peak} <span className="text-[11px] font-medium text-slate-400">pts</span>
                  </span>
                </div>
              </div>
            )}

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="predGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.16} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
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
                    minTickGap={24}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="Actual"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#actualGradient)"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="Predicted"
                    stroke="#6366f1"
                    strokeWidth={2.2}
                    strokeDasharray="5 4"
                    fillOpacity={1}
                    fill="url(#predGradient)"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Footnote Explanation */}
            <div className="flex items-start space-x-2.5 p-3.5 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900/50 text-xs text-indigo-900 dark:text-indigo-200">
              <Info className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Forecasts combine past clinic visit trends, day-of-week &amp; holiday schedules, and local weather conditions to help plan staffing ahead of time.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
