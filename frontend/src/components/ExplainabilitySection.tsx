import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Sparkles, Calendar, Stethoscope, SunMedium, Loader2 } from "lucide-react";
import { mlApi } from "@/api/mlApi";
import type { ShapExplanation } from "@/types/api";

export const ExplainabilitySection: React.FC = () => {
  const [department, setDepartment] = useState<string>("General Medicine");
  const [departments, setDepartments] = useState<string[]>(["General Medicine", "Cardiology", "Orthopedics", "Pediatrics", "Neurology", "Ent", "Dermatology"]);
  const [date, setDate] = useState<string>("2026-05-15");
  const [shapExp, setShapExp] = useState<ShapExplanation | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const loadDepts = async () => {
      try {
        const res = await mlApi.getDepartments();
        if (res && res.departments) setDepartments(res.departments);
      } catch {}
    };
    loadDepts();
  }, []);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    mlApi.getPredictionExplanation({ date, department })
      .then(res => {
        if (isMounted) {
          setShapExp(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, [date, department]);

  return (
    <Card className="w-full bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700/80 rounded-2xl overflow-hidden mt-6">
      <CardHeader className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 py-4 px-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 rounded-xl">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                Individual Prediction Explainability & SHAP Drivers
              </CardTitle>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Understanding feature contributions and exact SHAP impact for specific department predictions
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <div className="flex items-center space-x-1.5">
              <label className="font-semibold text-gray-500">Dept:</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="border border-gray-200 dark:border-gray-600 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
              >
                {departments.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-1.5">
              <label className="font-semibold text-gray-500">Date:</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="border border-gray-200 dark:border-gray-600 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
              />
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Core Drivers Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 bg-indigo-50/50 dark:bg-gray-900/50 rounded-xl border border-indigo-100 dark:border-gray-700 text-xs">
            <div className="flex items-center space-x-2 mb-2 text-indigo-700 dark:text-indigo-300 font-bold">
              <Calendar className="h-4 w-4" />
              <span>Historical Autoregressive Lags</span>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Prior day demand (<code className="bg-indigo-100 dark:bg-gray-800 px-1 rounded">patient_count_lag_1</code>) and 7/14/30-day rolling averages account for primary baseline demand signals.
            </p>
          </div>

          <div className="p-4 bg-teal-50/50 dark:bg-gray-900/50 rounded-xl border border-teal-100 dark:border-gray-700 text-xs">
            <div className="flex items-center space-x-2 mb-2 text-teal-700 dark:text-teal-300 font-bold">
              <Stethoscope className="h-4 w-4" />
              <span>Planned Operational Resources</span>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Target-date scheduled doctors, available beds, and OPD rooms establish upper capacity throughput limits.
            </p>
          </div>

          <div className="p-4 bg-amber-50/50 dark:bg-gray-900/50 rounded-xl border border-amber-100 dark:border-gray-700 text-xs">
            <div className="flex items-center space-x-2 mb-2 text-amber-700 dark:text-amber-300 font-bold">
              <SunMedium className="h-4 w-4" />
              <span>Calendar & Environmental</span>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Day of week patterns, seasonality, AQI, temperature, and rainfall modulate expected variance.
            </p>
          </div>
        </div>

        {/* Live SHAP Explanation Display */}
        {loading ? (
          <div className="flex items-center justify-center py-10 text-gray-400 text-sm">
            <Loader2 className="h-5 w-5 animate-spin mr-2 text-indigo-600" />
            Computing SHAP feature attributions...
          </div>
        ) : shapExp ? (
          <div className="bg-slate-900 dark:bg-gray-900 text-white rounded-xl p-6 border border-gray-700 shadow-xl space-y-6">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="h-5 w-5 text-amber-400" />
                <h4 className="text-sm font-bold text-amber-400">
                  Why was this prediction made? ({department} on {date})
                </h4>
              </div>
              <span className="text-xs bg-emerald-500/20 text-emerald-400 font-bold px-3 py-1 rounded-full">
                Predicted: {shapExp.prediction} patients
              </span>
            </div>

            <div className="p-3 bg-emerald-950/40 border border-emerald-500/20 text-emerald-200 text-xs rounded-lg">
              💡 {shapExp.narrative_explanation}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-gray-800/80 p-3 rounded-lg border border-emerald-500/20">
                <h5 className="font-bold text-emerald-400 mb-2">Top Factors Increasing Demand:</h5>
                <ol className="space-y-1.5">
                  {shapExp.top_positive_factors.map((f, i) => (
                    <li key={f.feature} className="flex justify-between">
                      <span>{i + 1}. {f.feature_name} ({f.value_formatted})</span>
                      <span className="font-bold text-emerald-400">+{f.shap_value.toFixed(1)}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-gray-800/80 p-3 rounded-lg border border-rose-500/20">
                <h5 className="font-bold text-rose-400 mb-2">Top Factors Decreasing Demand:</h5>
                {shapExp.top_negative_factors.length > 0 ? (
                  <ol className="space-y-1.5">
                    {shapExp.top_negative_factors.map((f, i) => (
                      <li key={f.feature} className="flex justify-between">
                        <span>{i + 1}. {f.feature_name} ({f.value_formatted})</span>
                        <span className="font-bold text-rose-400">{f.shap_value.toFixed(1)}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-gray-400 italic">No significant dampening factors.</p>
                )}
              </div>
            </div>

            {/* Horizontal SHAP Contribution Bar Chart */}
            <div className="space-y-2 pt-2 border-t border-gray-800">
              <div className="flex justify-between text-xs text-gray-400 font-semibold mb-2">
                <span>SHAP Feature Contribution Chart</span>
                <span>Expected Base Value: {shapExp.base_value != null ? shapExp.base_value.toFixed(1) : 'N/A'}</span>
              </div>
              <div className="space-y-2 bg-gray-950/60 p-3 rounded-lg border border-gray-800">
                {[...shapExp.top_positive_factors, ...shapExp.top_negative_factors]
                  .sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value))
                  .map((factor) => {
                    const maxShap = Math.max(
                      ...[...shapExp.top_positive_factors, ...shapExp.top_negative_factors].map(f => Math.abs(f.shap_value)),
                      1
                    );
                    const pct = Math.min(100, Math.max(8, (Math.abs(factor.shap_value) / maxShap) * 100));
                    const isPos = factor.direction === "positive";

                    return (
                      <div key={factor.feature} className="space-y-1 text-xs">
                        <div className="flex justify-between text-gray-300">
                          <span>{factor.feature_name} <span className="text-gray-500">({factor.value_formatted})</span></span>
                          <span className={isPos ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
                            {isPos ? `+${factor.shap_value.toFixed(1)}` : factor.shap_value.toFixed(1)}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isPos ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
};
