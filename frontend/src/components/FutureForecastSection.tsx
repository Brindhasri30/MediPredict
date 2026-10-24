import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { mlApi } from "@/api/mlApi";
import type { PredictionResult } from "@/types/api";
import { Loader2, TrendingUp, Calendar, Bed, Thermometer, ShieldAlert, Sparkles, UserX, SunMedium, Users, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface FutureForecastSectionProps {
  selectedDept: string;
  departments?: string[];
}

export const FutureForecastSection: React.FC<FutureForecastSectionProps> = ({
  selectedDept: initialDept,
  departments = ["Cardiology", "General Medicine", "Orthopedics", "Pediatrics", "Neurology", "Ent", "Dermatology"]
}) => {
  const getTomorrowDateStr = (): string => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  };

  const [dept, setDept] = useState<string>(initialDept || "General Medicine");
  const [forecastDate, setForecastDate] = useState<string>(getTomorrowDateStr());

  // Planned Hospital Resources
  const [doctorsAvailable, setDoctorsAvailable] = useState<number>(14);
  const [nursesAvailable, setNursesAvailable] = useState<number>(28);
  const [specialistsAvailable, setSpecialistsAvailable] = useState<number>(6);
  const [bedsAvailable, setBedsAvailable] = useState<number>(85);
  const [opdRoomsAvailable, setOpdRoomsAvailable] = useState<number>(10);

  // Weather Forecast
  const [temperatureC, setTemperatureC] = useState<number>(29.5);
  const [humidity, setHumidity] = useState<number>(75.0);
  const [rainfallMm, setRainfallMm] = useState<number>(2.0);
  const [aqi, setAqi] = useState<number>(70);
  const [pm25, setPm25] = useState<number>(25.0);
  const [pm10, setPm10] = useState<number>(50.0);

  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialDept) {
      setDept(initialDept);
    }
  }, [initialDept]);

  const handleForecast = async (targetDate: string, targetDept: string) => {
    if (!targetDate || !targetDept) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const forecast = await mlApi.generateFutureForecast({
        forecastDate: targetDate,
        department: targetDept,
        doctorsAvailable,
        nursesAvailable,
        specialistsAvailable,
        bedsAvailable,
        opdRoomsAvailable,
        temperatureC,
        humidity,
        rainfallMm,
        aqi,
        pm25,
        pm10
      });
      setResult(forecast);
    } catch (err: any) {
      let msg = err.message || "Failed to generate future forecast.";
      if (msg.includes("500") || msg.includes("Failed to connect")) {
        msg = "Forecasting service is currently unavailable.";
      } else if (msg.includes("Insufficient historical data")) {
        msg = "Insufficient historical data to generate this forecast.";
      } else if (msg.includes("missing")) {
        msg = "Required forecasting input is unavailable.";
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForecastTomorrow = () => {
    const tomorrowStr = getTomorrowDateStr();
    setForecastDate(tomorrowStr);
    handleForecast(tomorrowStr, dept);
  };

  return (
    <Card className="w-full mt-6 bg-gradient-to-br from-emerald-50 via-teal-50 to-white dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 shadow-xl border-emerald-100 dark:border-gray-700">
      <CardHeader className="border-b border-emerald-100 dark:border-gray-700 bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <Sparkles className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              <CardTitle className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-400 dark:to-teal-300">
                Future Patient Demand Forecast (Operational-Aware)
              </CardTitle>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              True future forecasting using planned hospital resources & weather parameters.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="flex items-center space-x-2">
              <label className="text-xs font-semibold text-gray-500 uppercase">Dept:</label>
              <select
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                className="text-sm border border-emerald-200 dark:border-gray-600 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-xs font-semibold text-gray-500 uppercase">Date:</label>
              <input
                type="date"
                value={forecastDate}
                onChange={(e) => setForecastDate(e.target.value)}
                className="text-sm border border-emerald-200 dark:border-gray-600 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <Button
              onClick={() => handleForecast(forecastDate, dept)}
              disabled={loading || !forecastDate || !dept}
              className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition-all hover:shadow-lg"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating future forecast...
                </>
              ) : (
                "Forecast Demand"
              )}
            </Button>

            <Button
              onClick={handleForecastTomorrow}
              disabled={loading || !dept}
              variant="outline"
              className="border-emerald-600 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
            >
              <Calendar className="mr-2 h-4 w-4" />
              Forecast Tomorrow
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        {/* Planned Inputs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white/80 dark:bg-gray-800/80 p-4 rounded-xl border border-emerald-100 dark:border-gray-700 shadow-sm">
          {/* Planned Hospital Resources */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Stethoscope className="h-4 w-4 text-emerald-600" />
              <h4 className="text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Planned Hospital Resources</h4>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-gray-500 mb-1">Doctors</label>
                <input
                  type="number"
                  value={doctorsAvailable}
                  onChange={(e) => setDoctorsAvailable(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">Nurses</label>
                <input
                  type="number"
                  value={nursesAvailable}
                  onChange={(e) => setNursesAvailable(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">Specialists</label>
                <input
                  type="number"
                  value={specialistsAvailable}
                  onChange={(e) => setSpecialistsAvailable(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">Beds</label>
                <input
                  type="number"
                  value={bedsAvailable}
                  onChange={(e) => setBedsAvailable(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">OPD Rooms</label>
                <input
                  type="number"
                  value={opdRoomsAvailable}
                  onChange={(e) => setOpdRoomsAvailable(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
            </div>
          </div>

          {/* Weather Forecast Parameters */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <SunMedium className="h-4 w-4 text-amber-500" />
              <h4 className="text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Weather Forecast Inputs</h4>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-gray-500 mb-1">Temp (°C)</label>
                <input
                  type="number"
                  step="0.5"
                  value={temperatureC}
                  onChange={(e) => setTemperatureC(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">Humidity (%)</label>
                <input
                  type="number"
                  value={humidity}
                  onChange={(e) => setHumidity(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">Rainfall (mm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={rainfallMm}
                  onChange={(e) => setRainfallMm(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">AQI</label>
                <input
                  type="number"
                  value={aqi}
                  onChange={(e) => setAqi(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">PM2.5</label>
                <input
                  type="number"
                  step="0.1"
                  value={pm25}
                  onChange={(e) => setPm25(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-gray-500 mb-1">PM10</label>
                <input
                  type="number"
                  step="0.1"
                  value={pm10}
                  onChange={(e) => setPm10(Number(e.target.value))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                />
              </div>
            </div>
          </div>
        </div>

        {error && (
          <Alert variant="destructive" className="border-red-200 bg-red-50 text-red-800 dark:bg-red-950/40 dark:border-red-800 dark:text-red-300">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Forecast Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {result ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between p-3 bg-emerald-100/50 dark:bg-emerald-950/30 rounded-lg border border-emerald-200 dark:border-emerald-900 text-sm">
              <div>
                <span className="font-semibold text-emerald-900 dark:text-emerald-200">Forecast Target:</span>{" "}
                <span className="text-gray-700 dark:text-gray-300">{result.department} on {result.date}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-600 text-white">
                  STATUS: NORMAL
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-600 text-white">
                  TYPE: FUTURE FORECAST
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Predicted Demand */}
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-emerald-100 dark:border-gray-700">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400 rounded-lg">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-200">Predicted Demand</h3>
                </div>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {result.predictedPatientCount}
                  <span className="text-sm font-normal text-gray-500 ml-2">patients</span>
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                  Operational-Aware Forecast
                </p>
              </div>

              {/* Actual Demand - Future Date Display */}
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400 rounded-lg">
                    <UserX className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-200">Actual Demand</h3>
                </div>
                <p className="text-xl font-bold text-gray-400 dark:text-gray-500 mt-2">
                  NOT AVAILABLE
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  Recorded post-visit
                </p>
              </div>

              {/* Anomaly Status */}
              <div className="p-4 bg-slate-50 dark:bg-gray-800 rounded-xl shadow-sm border border-slate-200 dark:border-gray-700">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-slate-200 text-slate-700 dark:bg-gray-700 dark:text-gray-300 rounded-lg">
                    <Thermometer className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-200">Anomaly Status</h3>
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-gray-300 mt-2 leading-relaxed">
                  NOT AVAILABLE UNTIL ACTUAL DATA IS RECORDED
                </p>
              </div>

              {/* Resource Requirements */}
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-emerald-100 dark:border-gray-700">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-teal-100 text-teal-600 dark:bg-teal-900/40 dark:text-teal-400 rounded-lg">
                    <Bed className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-200">Required Resources</h3>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                  <div className="flex justify-between"><span className="text-gray-500">Doctors:</span><span className="font-semibold text-gray-800 dark:text-gray-200">{result.requiredDoctors}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Nurses:</span><span className="font-semibold text-gray-800 dark:text-gray-200">{result.requiredNurses}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Specialists:</span><span className="font-semibold text-gray-800 dark:text-gray-200">{result.requiredSpecialists}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Beds:</span><span className="font-semibold text-gray-800 dark:text-gray-200">{result.requiredBeds}</span></div>
                  <div className="flex justify-between col-span-2"><span className="text-gray-500">OPD Rooms:</span><span className="font-semibold text-gray-800 dark:text-gray-200">{result.requiredOpdRooms}</span></div>
                </div>
              </div>
            </div>

            {/* Why was this prediction made? SHAP Explainability Section */}
            {result.shapExplanation && (
              <div className="mt-6 bg-slate-900/90 dark:bg-gray-900 border border-emerald-500/30 text-white rounded-xl p-6 shadow-2xl backdrop-blur-md">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-gray-700/60 pb-4 mb-5 gap-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg text-white shadow-md">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">
                        Why was this prediction made?
                      </h3>
                      <p className="text-xs text-gray-400">
                        SHAP-Based Individual Prediction Explainability & Impact Attribution
                      </p>
                    </div>
                  </div>
                  <div className="bg-gray-800/80 px-4 py-2 rounded-lg border border-emerald-500/20 text-right">
                    <span className="text-[11px] font-semibold text-gray-400 block uppercase tracking-wider">Predicted Demand</span>
                    <span className="text-2xl font-extrabold text-emerald-400">{result.predictedPatientCount} <span className="text-xs font-normal text-gray-300">patients</span></span>
                  </div>
                </div>

                {/* Human-Readable Narrative Explanation */}
                <div className="mb-6 p-4 rounded-lg bg-emerald-950/40 border border-emerald-500/20 text-emerald-100 text-sm leading-relaxed font-medium flex items-start space-x-3">
                  <div className="mt-0.5 text-emerald-400 text-lg">💡</div>
                  <div>{result.shapExplanation.narrative_explanation}</div>
                </div>

                {/* Top Factors Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  {/* Top Factors Increasing Demand */}
                  <div className="bg-gray-800/80 rounded-xl p-4 border border-emerald-500/20 shadow-inner">
                    <h4 className="text-sm font-bold text-emerald-400 flex items-center space-x-2 mb-3">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                      <span>Top factors increasing demand:</span>
                    </h4>
                    <ol className="space-y-2 text-xs">
                      {result.shapExplanation.top_positive_factors.map((factor, idx) => (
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

                  {/* Top Factors Decreasing Demand */}
                  <div className="bg-gray-800/80 rounded-xl p-4 border border-rose-500/20 shadow-inner">
                    <h4 className="text-sm font-bold text-rose-400 flex items-center space-x-2 mb-3">
                      <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse"></span>
                      <span>Top factors decreasing demand:</span>
                    </h4>
                    {result.shapExplanation.top_negative_factors.length > 0 ? (
                      <ol className="space-y-2 text-xs">
                        {result.shapExplanation.top_negative_factors.map((factor, idx) => (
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
                      <p className="text-xs text-gray-400 italic py-2">No significant negative factors identified.</p>
                    )}
                  </div>
                </div>

                {/* Horizontal SHAP Contribution Bar Chart */}
                <div>
                  <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-4 flex items-center justify-between">
                    <span>Feature SHAP Contribution Chart</span>
                    <span className="text-[11px] font-normal text-gray-400">Baseline Expectation: {result.shapExplanation.base_value != null ? result.shapExplanation.base_value.toFixed(1) : 'N/A'} patients</span>
                  </h4>
                  <div className="space-y-3 bg-gray-950/60 p-4 rounded-xl border border-gray-800">
                    {[...result.shapExplanation.top_positive_factors, ...result.shapExplanation.top_negative_factors]
                      .sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value))
                      .map((factor) => {
                        const maxShap = Math.max(
                          ...[...result.shapExplanation!.top_positive_factors, ...result.shapExplanation!.top_negative_factors].map(f => Math.abs(f.shap_value)),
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
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <TrendingUp className="h-10 w-10 mx-auto mb-2 text-emerald-300 dark:text-emerald-700" />
              <p className="text-sm">Specify planned resources & weather forecast above, then click "Forecast Demand" or "Forecast Tomorrow".</p>
            </div>
          )
        )}
      </CardContent>
    </Card>
  );
};
