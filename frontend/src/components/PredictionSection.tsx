import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { mlApi } from "@/api/mlApi";
import type { PredictionResult, ShapExplanation } from "@/types/api";
import { Loader2, Activity, User, Bed, Thermometer, ShieldAlert, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface PredictionSectionProps {
  selectedDept: string;
  startDate: string;
}

export const PredictionSection: React.FC<PredictionSectionProps> = ({
  selectedDept,
  startDate,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [shapExplanation, setShapExplanation] = useState<ShapExplanation | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setResult(null);
    setShapExplanation(null);
    setError(null);
    if (!startDate || !selectedDept) return;
    
    mlApi.getPredictionResult({ date: startDate, department: selectedDept })
      .then((res: any) => {
        if (res && res.predictedPatientCount !== undefined) {
          setResult(res);
          if (res.shapExplanation) {
            setShapExplanation(res.shapExplanation);
          } else {
            mlApi.getPredictionExplanation({ date: startDate, department: selectedDept })
              .then(exp => setShapExplanation(exp))
              .catch(() => {});
          }
        }
      })

      .catch(() => {});
  }, [startDate, selectedDept]);

  const handleGenerate = async () => {
    if (!startDate || !selectedDept) return;
    setLoading(true);
    setError(null);
    setShapExplanation(null);
    try {
      const prediction = await mlApi.generatePrediction({
        date: startDate,
        department: selectedDept
      });
      setResult(prediction);
      if (prediction.shapExplanation) {
        setShapExplanation(prediction.shapExplanation);
      } else {
        const exp = await mlApi.getPredictionExplanation({ date: startDate, department: selectedDept });
        setShapExplanation(exp);
      }
    } catch (err: any) {
      setError(err.message || "Failed to generate prediction.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full mt-6 bg-gradient-to-br from-indigo-50 to-white dark:from-gray-900 dark:to-gray-800 shadow-xl border-indigo-100 dark:border-gray-700">
      <CardHeader className="border-b border-indigo-100 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
              Live Prediction Engine with SHAP Explainability
            </CardTitle>
            <p className="text-sm text-gray-500 mt-1">
              Generate real-time patient demand forecasts and individual SHAP attributions for {selectedDept} on {startDate || "selected date"}.
            </p>
          </div>
          <Button 
            onClick={handleGenerate} 
            disabled={loading || !startDate || !selectedDept}
            className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-all hover:shadow-lg"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating forecast...
              </>
            ) : (
              "Generate Forecast"
            )}
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="pt-6 space-y-6">
        {error && (
          <Alert variant="destructive" className="mb-6">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Prediction Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {result ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                    <Activity className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-200">Predicted Demand</h3>
                </div>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {result.predictedPatientCount}
                  <span className="text-sm font-normal text-gray-500 ml-2">patients</span>
                </p>
              </div>

              {result.actualPatientCount !== undefined && result.actualPatientCount !== null && (
                <div className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <div className="flex items-center space-x-3 mb-2">
                    <div className="p-2 bg-gray-100 text-gray-600 rounded-lg">
                      <User className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold text-gray-700 dark:text-gray-200">Actual Demand</h3>
                  </div>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {result.actualPatientCount}
                    <span className="text-sm font-normal text-gray-500 ml-2">patients</span>
                  </p>
                  {result.predictionError !== undefined && (
                    <p className="text-sm text-gray-500 mt-1">
                      Error: {result.predictionError > 0 ? '+' : ''}{result.predictionError}
                    </p>
                  )}
                </div>
              )}

              {result.anomalyLabel && (
                <div className={`p-4 rounded-xl shadow-sm border ${
                  result.anomalyLabel === 'PATIENT_SURGE' ? 'bg-red-50 border-red-200 dark:bg-red-900/20' :
                  result.anomalyLabel === 'PATIENT_DROP' ? 'bg-amber-50 border-amber-200 dark:bg-amber-900/20' :
                  'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20'
                }`}>
                  <div className="flex items-center space-x-3 mb-2">
                    <div className={`p-2 rounded-lg ${
                      result.anomalyLabel === 'PATIENT_SURGE' ? 'bg-red-100 text-red-600' :
                      result.anomalyLabel === 'PATIENT_DROP' ? 'bg-amber-100 text-amber-600' :
                      'bg-emerald-100 text-emerald-600'
                    }`}>
                      <Thermometer className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold text-gray-700 dark:text-gray-200">Anomaly Status</h3>
                  </div>
                  <p className="text-xl font-bold text-gray-900 dark:text-white mt-2">
                    {result.anomalyLabel.replace('_', ' ')}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">Severity: {result.severity}</p>
                </div>
              )}

              {result.requiredDoctors !== undefined && result.requiredDoctors !== null && (
                <div className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <div className="flex items-center space-x-3 mb-2">
                    <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                      <Bed className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold text-gray-700 dark:text-gray-200">Resource Requirements</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
                    <div className="flex justify-between"><span className="text-gray-500">Doctors:</span><span className="font-medium">{result.requiredDoctors}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">Nurses:</span><span className="font-medium">{result.requiredNurses}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">Specialists:</span><span className="font-medium">{result.requiredSpecialists}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">Beds:</span><span className="font-medium">{result.requiredBeds}</span></div>
                  </div>
                </div>
              )}
              
            </div>

            {/* Why was this prediction made? SHAP Explainability Section */}
            {shapExplanation && (
              <div className="mt-6 bg-slate-900/90 dark:bg-gray-900 border border-indigo-500/30 text-white rounded-xl p-6 shadow-2xl backdrop-blur-md">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-gray-700/60 pb-4 mb-5 gap-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2.5 bg-gradient-to-r from-indigo-500 to-violet-500 rounded-lg text-white shadow-md">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-200">
                        Why was this prediction made?
                      </h3>
                      <p className="text-xs text-gray-400">
                        Individual Prediction SHAP Explainability & Contribution Breakdown
                      </p>
                    </div>
                  </div>
                  <div className="bg-gray-800/80 px-4 py-2 rounded-lg border border-indigo-500/20 text-right">
                    <span className="text-[11px] font-semibold text-gray-400 block uppercase tracking-wider">Predicted Demand</span>
                    <span className="text-2xl font-extrabold text-indigo-400">{shapExplanation.prediction} <span className="text-xs font-normal text-gray-300">patients</span></span>
                  </div>
                </div>

                {/* Narrative Explanation */}
                <div className="mb-6 p-4 rounded-lg bg-indigo-950/40 border border-indigo-500/20 text-indigo-100 text-sm leading-relaxed font-medium flex items-start space-x-3">
                  <div className="mt-0.5 text-indigo-400 text-lg">💡</div>
                  <div>{shapExplanation.narrative_explanation}</div>
                </div>

                {/* Top Factors Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  {/* Increasing Factors */}
                  <div className="bg-gray-800/80 rounded-xl p-4 border border-emerald-500/20 shadow-inner">
                    <h4 className="text-sm font-bold text-emerald-400 flex items-center space-x-2 mb-3">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                      <span>Top factors increasing demand:</span>
                    </h4>
                    <ol className="space-y-2 text-xs">
                      {shapExplanation.top_positive_factors.map((factor, idx) => (
                        <li key={factor.feature} className="flex justify-between items-center bg-emerald-950/30 px-3 py-2 rounded-md border border-emerald-500/10">
                          <span className="font-medium text-gray-200">
                            <span className="text-emerald-400 font-bold mr-2">{idx + 1}.</span>
                            {factor.feature_name}
                            <span className="text-gray-400 ml-1 text-[11px]">({factor.value_formatted})</span>
                          </span>
                          <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[11px]">
                            +{factor.shap_value.toFixed(1)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Decreasing Factors */}
                  <div className="bg-gray-800/80 rounded-xl p-4 border border-rose-500/20 shadow-inner">
                    <h4 className="text-sm font-bold text-rose-400 flex items-center space-x-2 mb-3">
                      <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse"></span>
                      <span>Top factors decreasing demand:</span>
                    </h4>
                    {shapExplanation.top_negative_factors.length > 0 ? (
                      <ol className="space-y-2 text-xs">
                        {shapExplanation.top_negative_factors.map((factor, idx) => (
                          <li key={factor.feature} className="flex justify-between items-center bg-rose-950/30 px-3 py-2 rounded-md border border-rose-500/10">
                            <span className="font-medium text-gray-200">
                              <span className="text-rose-400 font-bold mr-2">{idx + 1}.</span>
                              {factor.feature_name}
                              <span className="text-gray-400 ml-1 text-[11px]">({factor.value_formatted})</span>
                            </span>
                            <span className="font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded text-[11px]">
                              {factor.shap_value.toFixed(1)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-xs text-gray-400 italic py-2">No significant negative drivers identified.</p>
                    )}
                  </div>
                </div>

                {/* Horizontal SHAP Contribution Bar Chart */}
                <div>
                  <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-4 flex items-center justify-between">
                    <span>Feature SHAP Contribution Chart</span>
                    <span className="text-[11px] font-normal text-gray-400">Baseline Expectation: {shapExplanation.base_value != null ? shapExplanation.base_value.toFixed(1) : 'N/A'} patients</span>
                  </h4>
                  <div className="space-y-3 bg-gray-950/60 p-4 rounded-xl border border-gray-800">
                    {[...shapExplanation.top_positive_factors, ...shapExplanation.top_negative_factors]
                      .sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value))
                      .map((factor) => {
                        const maxShap = Math.max(
                          ...[...shapExplanation.top_positive_factors, ...shapExplanation.top_negative_factors].map(f => Math.abs(f.shap_value)),
                          1
                        );
                        const pct = Math.min(100, Math.max(8, (Math.abs(factor.shap_value) / maxShap) * 100));
                        const isPos = factor.direction === "positive";

                        return (
                          <div key={factor.feature} className="space-y-1 text-xs">
                            <div className="flex justify-between text-gray-300 font-medium">
                              <span>{factor.feature_name} <span className="text-gray-500 font-normal">({factor.value_formatted})</span></span>
                              <span className={isPos ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
                                {isPos ? `+${factor.shap_value.toFixed(1)}` : factor.shap_value.toFixed(1)}
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-gray-800 rounded-full overflow-hidden flex items-center">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isPos
                                    ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                                    : "bg-gradient-to-r from-rose-500 to-amber-500"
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
            )}
          </div>
        ) : (
          !loading && !error && (
            <div className="text-center py-12 text-gray-500">
              <Activity className="h-12 w-12 mx-auto mb-4 text-indigo-200" />
              <p>Select date & department above, then click "Generate Forecast" to see ML predictions & SHAP explanations.</p>
            </div>
          )
        )}
      </CardContent>
    </Card>
  );
};
