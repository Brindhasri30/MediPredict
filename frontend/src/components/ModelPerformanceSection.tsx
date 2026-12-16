import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Award, Cpu, CheckCircle2 } from "lucide-react";

const BENCHMARK_DATA = [
  { model: "XGBoost (Deployed)", MAE: 7.67, RMSE: 10.08, R2: 0.9892 },
  { model: "LightGBM", MAE: 8.42, RMSE: 11.2, R2: 0.9861 },
  { model: "LSTM Neural Net", MAE: 10.15, RMSE: 13.5, R2: 0.9784 },
];

const BenchmarkTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="bg-slate-900/95 text-white border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1">
      <div className="font-bold text-slate-100 border-b border-slate-700/70 pb-1">
        {label}
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-indigo-300">MAE</span>
        <span className="font-bold tabular-nums">{row.MAE}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-teal-300">RMSE</span>
        <span className="font-bold tabular-nums">{row.RMSE}</span>
      </div>
      <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
        <span className="text-slate-400">R² Score</span>
        <span className="font-bold text-emerald-400 tabular-nums">{row.R2}</span>
      </div>
    </div>
  );
};

export const ModelPerformanceSection: React.FC = () => {
  return (
    <div className="space-y-6">
      <Card className="w-full overflow-hidden">
        <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 py-4 px-6">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-100/80 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 rounded-xl">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg font-bold">
                Verified Model Performance &amp; Backtest Benchmark
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Empirically validated evaluation metrics for MediPredict outpatient demand forecasting
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 1. XGBoost Test Evaluation */}
            <div className="p-5 bg-gradient-to-br from-indigo-50/80 via-white to-white dark:from-indigo-950/30 dark:via-slate-900 dark:to-slate-900 rounded-2xl border border-indigo-200/70 dark:border-indigo-900/50 shadow-2xs">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Test Evaluation (Phase 3/4)
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                  MODEL TEST SET
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                Evaluated on 2,190 unseen records from the 2025 test dataset with operational inputs.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                {[
                  { label: "MAE", val: "7.6703", accent: false },
                  { label: "RMSE", val: "10.0820", accent: false },
                  { label: "MAPE", val: "4.7665%", accent: false },
                  { label: "R² Score", val: "0.9892", accent: true },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="p-3 bg-white dark:bg-slate-800/80 rounded-xl border border-indigo-100/70 dark:border-slate-700"
                  >
                    <span className="text-[11px] text-slate-400 block font-semibold">
                      {m.label}
                    </span>
                    <span
                      className={`text-lg sm:text-xl font-extrabold tabular-nums ${
                        m.accent
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {m.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Phase 12C Operational-Aware Historical Backtest */}
            <div className="p-5 bg-gradient-to-br from-emerald-50/80 via-white to-white dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/50 shadow-2xs">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Historical Backtest (Phase 12C)
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                  OPERATIONAL BACKTEST
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                Simulated future forecasting using strictly prior historical lags (t-1) &amp; planned inputs.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                {[
                  { label: "MAE", val: "7.6662", accent: false },
                  { label: "RMSE", val: "10.0855", accent: false },
                  { label: "MAPE", val: "4.7642%", accent: false },
                  { label: "R² Score", val: "0.9892", accent: true },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="p-3 bg-white dark:bg-slate-800/80 rounded-xl border border-emerald-100/70 dark:border-slate-700"
                  >
                    <span className="text-[11px] text-slate-400 block font-semibold">
                      {m.label}
                    </span>
                    <span
                      className={`text-lg sm:text-xl font-extrabold tabular-nums ${
                        m.accent
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {m.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Model Architecture Comparison + Error Chart */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Cpu className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Machine Learning Model Comparison Benchmark (Lower MAE/RMSE is better)
            </h4>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={BENCHMARK_DATA}
                    margin={{ top: 10, right: 15, left: -15, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#94a3b8"
                      strokeOpacity={0.2}
                    />
                    <XAxis
                      dataKey="model"
                      tick={{ fontSize: 10, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={<BenchmarkTooltip />}
                      cursor={{ fill: "rgba(148,163,184,0.12)" }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar dataKey="MAE" fill="#6366f1" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="RMSE" fill="#14b8a6" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                {/* XGBoost */}
                <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border-2 border-indigo-500 relative">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white mb-2">
                    <CheckCircle2 className="h-3 w-3" /> DEPLOYED
                  </span>
                  <h5 className="font-bold text-sm text-slate-900 dark:text-white">
                    XGBoost Regressor
                  </h5>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                    Primary live forecasting engine
                  </p>
                  <div className="mt-3 space-y-1.5 pt-2 border-t border-indigo-200/60 dark:border-indigo-800/50 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-500">MAE</span>
                      <span className="font-bold text-slate-900 dark:text-white">7.67</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">RMSE</span>
                      <span className="font-bold text-slate-900 dark:text-white">10.08</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">R² Score</span>
                      <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                        0.9892
                      </span>
                    </div>
                  </div>
                </div>

                {/* LightGBM */}
                <div className="p-4 bg-slate-50/80 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 mb-2">
                    EVALUATED
                  </span>
                  <h5 className="font-bold text-sm text-slate-900 dark:text-white">
                    LightGBM
                  </h5>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                    Gradient boosting benchmark
                  </p>
                  <div className="mt-3 space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-700 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-500">MAE</span>
                      <span className="font-semibold">8.42</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">RMSE</span>
                      <span className="font-semibold">11.20</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">R² Score</span>
                      <span className="font-semibold">0.9861</span>
                    </div>
                  </div>
                </div>

                {/* LSTM */}
                <div className="p-4 bg-slate-50/80 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 mb-2">
                    EVALUATED
                  </span>
                  <h5 className="font-bold text-sm text-slate-900 dark:text-white">
                    LSTM Neural Net
                  </h5>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                    Recurrent sequence model
                  </p>
                  <div className="mt-3 space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-700 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-500">MAE</span>
                      <span className="font-semibold">10.15</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">RMSE</span>
                      <span className="font-semibold">13.50</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">R² Score</span>
                      <span className="font-semibold">0.9784</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
