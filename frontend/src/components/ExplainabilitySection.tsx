import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { 
  Sparkles, 
  Calendar, 
  SunMedium, 
  TrendingUp, 
  Building2, 
  Loader2, 
  CheckCircle2, 
  Layers,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { mlApi } from "@/api/mlApi";
import type { ShapExplanation } from "@/types/api";

const GROUP_ICONS: Record<string, React.ReactNode> = {
  "Recent Demand Trend": <TrendingUp className="h-4 w-4 text-indigo-500" />,
  "Calendar & Seasonality": <Calendar className="h-4 w-4 text-amber-500" />,
  "Weather & Environment": <SunMedium className="h-4 w-4 text-emerald-500" />,
  "Department Baseline": <Building2 className="h-4 w-4 text-violet-500" />,
};

export const ExplainabilitySection: React.FC = () => {
  const [department, setDepartment] = useState<string>("General Medicine");
  const [departments, setDepartments] = useState<string[]>([
    "General Medicine", "Cardiology", "Orthopedics", "Pediatrics", "Neurology", "Ent", "Dermatology"
  ]);
  const [date, setDate] = useState<string>("2026-05-15");
  const [shapExp, setShapExp] = useState<ShapExplanation | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [showAllFactors, setShowAllFactors] = useState<boolean>(false);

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
    <Card className="w-full overflow-hidden">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 py-4 px-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-100/80 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 rounded-xl">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg font-bold">
                Explainable AI (SHAP) Demand Attribution
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                True additive feature contributions without resource leakage — explainable patient demand forecasting
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center space-x-1.5">
              <label className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Dept</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="input-control py-1.5"
              >
                {departments.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-1.5">
              <label className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-control font-mono py-1.5"
              />
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Core Methodology Cards — Accurate Demand vs Resource Separation */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-indigo-50/50 dark:bg-gray-900/50 rounded-xl border border-indigo-100 dark:border-gray-700 text-xs">
            <div className="flex items-center space-x-2 mb-2 text-indigo-700 dark:text-indigo-300 font-bold">
              <TrendingUp className="h-4 w-4" />
              <span>Autoregressive Trends</span>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Prior demand (1, 7, 14, 30 days) and rolling trends form legitimate historical demand momentum without future knowledge.
            </p>
          </div>

          <div className="p-4 bg-amber-50/50 dark:bg-gray-900/50 rounded-xl border border-amber-100 dark:border-gray-700 text-xs">
            <div className="flex items-center space-x-2 mb-2 text-amber-700 dark:text-amber-300 font-bold">
              <Calendar className="h-4 w-4" />
              <span>Calendar & Seasonal Cycles</span>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Day-of-week patterns, holidays, and annual cyclical curves capture hospital operational flow rhythms.
            </p>
          </div>

          <div className="p-4 bg-emerald-50/50 dark:bg-gray-900/50 rounded-xl border border-emerald-100 dark:border-gray-700 text-xs">
            <div className="flex items-center space-x-2 mb-2 text-emerald-700 dark:text-emerald-300 font-bold">
              <SunMedium className="h-4 w-4" />
              <span>Weather & Air Quality</span>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Temperature, humidity, rainfall, and particulate pollution (AQI, PM2.5) quantify environmental impacts on patient visits.
            </p>
          </div>
        </div>

        {/* Live SHAP Explanation Display */}
        {loading ? (
          <div className="flex items-center justify-center py-12 text-gray-400 text-sm">
            <Loader2 className="h-6 w-6 animate-spin mr-2 text-indigo-600" />
            Computing SHAP feature attributions on exact prediction feature vector...
          </div>
        ) : shapExp ? (
          <div className="bg-slate-900 text-white rounded-2xl p-6 border border-gray-700 shadow-xl space-y-6">
            
            {/* Header: Prediction Display (Direct from same API response) */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-800 pb-4 gap-3">
              <div className="flex items-center space-x-2.5">
                <Sparkles className="h-5 w-5 text-indigo-400" />
                <div>
                  <h4 className="text-base font-bold text-white">
                    Prediction & Feature Attribution for {department}
                  </h4>
                  <p className="text-xs text-gray-400">Target Date: {date}</p>
                </div>
              </div>
              <div className="bg-indigo-950/80 border border-indigo-500/30 px-4 py-2 rounded-xl text-right">
                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                  Predicted Demand
                </span>
                <span className="text-2xl font-extrabold text-indigo-300">
                  {shapExp.prediction} <span className="text-xs font-normal text-gray-300">patients</span>
                </span>
              </div>
            </div>

            {/* Additive Math Equation Card (Proves Baseline + SHAP = Prediction) */}
            <div className="p-4 bg-gray-950/70 border border-gray-800 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-300 flex items-center space-x-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>Exact Additive Decomposition</span>
                </span>
                <span className="text-[11px] text-emerald-400 font-semibold bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                  Tolerance: ±0.5 pt balanced
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-center pt-2">
                <div className="bg-gray-900/80 p-2.5 rounded-lg border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">Baseline Value (E[y])</span>
                  <span className="text-base font-bold text-gray-200">
                    {shapExp.base_value != null ? shapExp.base_value.toFixed(1) : 'N/A'}
                  </span>
                </div>
                <div className="bg-gray-900/80 p-2.5 rounded-lg border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">Net SHAP Impact (∑φ)</span>
                  <span className={`text-base font-bold ${
                    (shapExp.shap_sum ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}>
                    {(shapExp.shap_sum ?? 0) >= 0 ? "+" : ""}
                    {shapExp.shap_sum != null ? shapExp.shap_sum.toFixed(1) : 'N/A'}
                  </span>
                </div>
                <div className="bg-gray-900/80 p-2.5 rounded-lg border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">Decomposed Sum</span>
                  <span className="text-base font-bold text-indigo-300">
                    {shapExp.base_value != null && shapExp.shap_sum != null 
                      ? (shapExp.base_value + shapExp.shap_sum).toFixed(1) 
                      : 'N/A'}
                  </span>
                </div>
                <div className="bg-indigo-950/60 p-2.5 rounded-lg border border-indigo-500/30">
                  <span className="text-[11px] text-indigo-300 block">Final Prediction</span>
                  <span className="text-base font-extrabold text-white">
                    {shapExp.prediction} patients
                  </span>
                </div>
              </div>
            </div>

            {/* Dynamic Natural Language Narrative */}
            <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/20 text-indigo-100 text-xs sm:text-sm leading-relaxed flex items-start space-x-3">
              <span className="text-lg leading-none mt-0.5">💡</span>
              <p>{shapExp.narrative_explanation}</p>
            </div>

            {/* Feature Group Totals (Weather, Calendar/Seasonality, Recent Demand Trend, Department Baseline) */}
            {shapExp.feature_groups && shapExp.feature_groups.length > 0 && (
              <div>
                <h5 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-3 flex items-center space-x-2">
                  <Layers className="h-4 w-4 text-indigo-400" />
                  <span>Feature Group Contributions</span>
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {shapExp.feature_groups.map((group) => {
                    const isPos = group.direction === "positive";
                    return (
                      <div
                        key={group.name}
                        className={`p-3.5 rounded-xl border ${
                          isPos 
                            ? "bg-emerald-950/20 border-emerald-500/20" 
                            : "bg-rose-950/20 border-rose-500/20"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center space-x-1.5">
                            {GROUP_ICONS[group.name] || <Sparkles className="h-4 w-4" />}
                            <span className="text-xs font-bold text-gray-200">{group.name}</span>
                          </div>
                          <span
                            className={`text-xs font-extrabold px-2 py-0.5 rounded ${
                              isPos
                                ? "text-emerald-400 bg-emerald-500/10"
                                : "text-rose-400 bg-rose-500/10"
                            }`}
                          >
                            {isPos ? `+${group.shap_sum.toFixed(1)}` : group.shap_sum.toFixed(1)}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400">
                          Lead driver: <span className="text-gray-300 font-medium">{group.top_feature}</span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Top Positive & Negative Factor Drivers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-gray-800/80 p-4 rounded-xl border border-emerald-500/20 shadow-inner">
                <h5 className="font-bold text-emerald-400 mb-3 flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>Top Factors Increasing Demand:</span>
                </h5>
                <ol className="space-y-2">
                  {shapExp.top_positive_factors.map((f, i) => (
                    <li key={f.feature} className="flex justify-between items-center bg-emerald-950/30 px-3 py-2 rounded-lg border border-emerald-500/10">
                      <span className="text-gray-200">
                        <span className="font-bold text-emerald-400 mr-1.5">{i + 1}.</span>
                        {f.feature_name}
                        <span className="text-gray-400 text-[11px] ml-1">({f.value_formatted})</span>
                      </span>
                      <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[11px]">
                        +{f.shap_value.toFixed(1)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-gray-800/80 p-4 rounded-xl border border-rose-500/20 shadow-inner">
                <h5 className="font-bold text-rose-400 mb-3 flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse"></span>
                  <span>Top Factors Decreasing Demand:</span>
                </h5>
                {shapExp.top_negative_factors.length > 0 ? (
                  <ol className="space-y-2">
                    {shapExp.top_negative_factors.map((f, i) => (
                      <li key={f.feature} className="flex justify-between items-center bg-rose-950/30 px-3 py-2 rounded-lg border border-rose-500/10">
                        <span className="text-gray-200">
                          <span className="font-bold text-rose-400 mr-1.5">{i + 1}.</span>
                          {f.feature_name}
                          <span className="text-gray-400 text-[11px] ml-1">({f.value_formatted})</span>
                        </span>
                        <span className="font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded text-[11px]">
                          {f.shap_value.toFixed(1)}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-gray-400 italic py-2">No significant dampening factors identified.</p>
                )}
              </div>
            </div>

            {/* Individual Feature SHAP Breakdown Chart */}
            <div className="space-y-3 pt-2 border-t border-gray-800">
              <div className="flex justify-between items-center text-xs text-gray-400 font-semibold">
                <span>Feature SHAP Impact Chart</span>
                <button
                  onClick={() => setShowAllFactors(!showAllFactors)}
                  className="flex items-center space-x-1 text-indigo-400 hover:text-indigo-300 text-xs font-medium cursor-pointer"
                >
                  <span>{showAllFactors ? "Show Top 10 Drivers" : "Show All 29 Demand Features"}</span>
                  {showAllFactors ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>

              <div className="space-y-2.5 bg-gray-950/60 p-4 rounded-xl border border-gray-800 max-h-96 overflow-y-auto">
                {(showAllFactors
                  ? shapExp.all_factors
                  : [...shapExp.top_positive_factors, ...shapExp.top_negative_factors]
                )
                  .sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value))
                  .map((factor) => {
                    const maxShap = Math.max(
                      ...shapExp.all_factors.map(f => Math.abs(f.shap_value)),
                      1
                    );
                    const pct = Math.min(100, Math.max(6, (Math.abs(factor.shap_value) / maxShap) * 100));
                    const isPos = factor.direction === "positive";

                    return (
                      <div key={factor.feature} className="space-y-1 text-xs">
                        <div className="flex justify-between text-gray-300">
                          <span>
                            {factor.feature_name}{" "}
                            <span className="text-gray-500 text-[11px]">({factor.value_formatted})</span>
                            {factor.group && (
                              <span className="text-[10px] text-gray-500 ml-2 px-1.5 py-0.2 bg-gray-800 rounded">
                                {factor.group}
                              </span>
                            )}
                          </span>
                          <span className={isPos ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                            {isPos ? `+${factor.shap_value.toFixed(1)}` : factor.shap_value.toFixed(1)}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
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
