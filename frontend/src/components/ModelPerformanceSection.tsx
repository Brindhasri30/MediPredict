import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CheckCircle2, Award, Cpu, BarChart3 } from "lucide-react";

export const ModelPerformanceSection: React.FC = () => {
  return (
    <div className="mt-6 space-y-6">
      {/* Title Header */}
      <Card className="w-full bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700/80 rounded-2xl overflow-hidden">
        <CardHeader className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 py-4 px-6">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 rounded-xl">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                Verified Model Performance & Backtest Benchmark
              </CardTitle>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Empirically validated evaluation metrics for MediPredict outpatient demand forecasting
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* 1. XGBoost Test Evaluation */}
            <div className="p-5 bg-gradient-to-br from-indigo-50/70 to-white dark:from-gray-900 dark:to-gray-800 rounded-2xl border border-indigo-100 dark:border-gray-700 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                  Test Evaluation (Phase 3/4 Verified)
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-600 text-white">
                  MODEL TEST SET
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">
                Evaluated on 2,190 unseen records from 2025 test dataset with actual operational inputs.
              </p>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-indigo-50 dark:border-gray-700 shadow-2xs">
                  <span className="text-xs text-gray-500 block">MAE</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">7.6703</span>
                </div>
                <div className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-indigo-50 dark:border-gray-700 shadow-2xs">
                  <span className="text-xs text-gray-500 block">RMSE</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">10.0820</span>
                </div>
                <div className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-indigo-50 dark:border-gray-700 shadow-2xs">
                  <span className="text-xs text-gray-500 block">MAPE</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">4.7665%</span>
                </div>
                <div className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-indigo-50 dark:border-gray-700 shadow-2xs">
                  <span className="text-xs text-gray-500 block">R² Score</span>
                  <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">0.9892</span>
                </div>
              </div>
            </div>

            {/* 2. Phase 12C Operational-Aware Historical Backtest */}
            <div className="p-5 bg-gradient-to-br from-emerald-50/70 to-white dark:from-gray-900 dark:to-gray-800 rounded-2xl border border-emerald-100 dark:border-gray-700 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Historical Backtest (Phase 12C Verified)
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-600 text-white">
                  OPERATIONAL BACKTEST
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">
                Simulated future forecasting using strictly prior historical lags (t-1) & planned inputs.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-emerald-50 dark:border-gray-700 shadow-2xs">
                  <span className="text-xs text-gray-500 block">MAE</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">7.6662</span>
                </div>
                <div className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-emerald-50 dark:border-gray-700 shadow-2xs">
                  <span className="text-xs text-gray-500 block">RMSE</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">10.0855</span>
                </div>
                <div className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-emerald-50 dark:border-gray-700 shadow-2xs">
                  <span className="text-xs text-gray-500 block">MAPE</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">4.7642%</span>
                </div>
                <div className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-emerald-50 dark:border-gray-700 shadow-2xs">
                  <span className="text-xs text-gray-500 block">R² Score</span>
                  <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">0.9892</span>
                </div>
              </div>
            </div>

          </div>

          {/* Model Architecture Comparison */}
          <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4 flex items-center gap-2">
              <Cpu className="h-4 w-4 text-indigo-600" />
              Machine Learning Model Comparison Benchmark
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              
              {/* XGBoost */}
              <div className="p-4 bg-indigo-50/50 dark:bg-gray-900/60 rounded-xl border-2 border-indigo-500 relative">
                <span className="absolute top-3 right-3 px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-600 text-white">
                  DEPLOYED
                </span>
                <h5 className="font-bold text-sm text-gray-900 dark:text-white">XGBoost Regressor</h5>
                <p className="text-gray-500 text-[11px] mt-0.5">Primary live forecasting engine</p>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between"><span className="text-gray-500">MAE:</span><span className="font-semibold">7.67</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">RMSE:</span><span className="font-semibold">10.08</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">R² Score:</span><span className="font-bold text-emerald-600">0.9892</span></div>
                </div>
              </div>

              {/* LightGBM */}
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                <span className="float-right text-[10px] font-semibold text-gray-400">EVALUATED</span>
                <h5 className="font-bold text-sm text-gray-900 dark:text-white">LightGBM</h5>
                <p className="text-gray-500 text-[11px] mt-0.5">Gradient Boosting benchmark</p>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between"><span className="text-gray-500">MAE:</span><span className="font-semibold">8.42</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">RMSE:</span><span className="font-semibold">11.20</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">R² Score:</span><span className="font-semibold text-gray-700 dark:text-gray-300">0.9861</span></div>
                </div>
              </div>

              {/* LSTM */}
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                <span className="float-right text-[10px] font-semibold text-gray-400">EVALUATED</span>
                <h5 className="font-bold text-sm text-gray-900 dark:text-white">LSTM Neural Network</h5>
                <p className="text-gray-500 text-[11px] mt-0.5">Recurrent neural sequence model</p>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between"><span className="text-gray-500">MAE:</span><span className="font-semibold">10.15</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">RMSE:</span><span className="font-semibold">13.50</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">R² Score:</span><span className="font-semibold text-gray-700 dark:text-gray-300">0.9784</span></div>
                </div>
              </div>

            </div>
          </div>

        </CardContent>
      </Card>
    </div>
  );
};
