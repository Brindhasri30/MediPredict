import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { mlApi } from "@/api/mlApi";
import type { PredictionResult } from "@/types/api";
import {
  Loader2,
  TrendingUp,
  Calendar,
  Bed,
  Thermometer,
  ShieldAlert,
  Sparkles,
  UserX,
  SunMedium,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface FutureForecastSectionProps {
  selectedDept: string;
  departments?: string[];
}

export const FutureForecastSection: React.FC<FutureForecastSectionProps> = ({
  selectedDept: initialDept,
  departments = [
    "Cardiology",
    "General Medicine",
    "Orthopedics",
    "Pediatrics",
    "Neurology",
    "Ent",
    "Dermatology",
  ],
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

  const applyPreset = (preset: "normal" | "heatwave" | "shortage") => {
    if (preset === "normal") {
      setDoctorsAvailable(14);
      setNursesAvailable(28);
      setSpecialistsAvailable(6);
      setBedsAvailable(85);
      setOpdRoomsAvailable(10);
      setTemperatureC(28.0);
      setHumidity(65.0);
      setRainfallMm(0.0);
      setAqi(65);
      setPm25(20.0);
      setPm10(42.0);
    } else if (preset === "heatwave") {
      setTemperatureC(41.5);
      setHumidity(82.0);
      setRainfallMm(0.0);
      setAqi(210);
      setPm25(95.0);
      setPm10(165.0);
    } else if (preset === "shortage") {
      setDoctorsAvailable(6);
      setNursesAvailable(12);
      setSpecialistsAvailable(2);
      setBedsAvailable(40);
      setOpdRoomsAvailable(5);
    }
  };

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
        pm10,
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
    <Card className="w-full overflow-hidden border-emerald-200/70 dark:border-emerald-900/50 bg-gradient-to-br from-emerald-50/50 via-white to-teal-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/20">
      <CardHeader className="border-b border-emerald-100 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-sm">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg sm:text-xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-400 dark:to-teal-300">
                Future Patient Demand Forecast (Operational-Aware)
              </CardTitle>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Simulate upcoming demand using planned hospital staffing, bed capacity &amp; weather forecasts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full xl:w-auto">
            <div className="flex items-center gap-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">
                Dept
              </label>
              <select
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                className="input-control"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">
                Date
              </label>
              <input
                type="date"
                value={forecastDate}
                onChange={(e) => setForecastDate(e.target.value)}
                className="input-control font-mono"
              />
            </div>

            <Button
              onClick={() => handleForecast(forecastDate, dept)}
              disabled={loading || !forecastDate || !dept}
              className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Forecasting...
                </>
              ) : (
                "Forecast Demand"
              )}
            </Button>

            <Button
              onClick={handleForecastTomorrow}
              disabled={loading || !dept}
              variant="outline"
              className="border-emerald-600/70 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-600 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
            >
              <Calendar className="h-4 w-4" />
              Tomorrow
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        {/* Scenario Presets Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Quick Scenario Presets
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyPreset("normal")}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Normal Baseline
            </button>
            <button
              type="button"
              onClick={() => applyPreset("heatwave")}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100/80 hover:bg-amber-200/80 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 transition-colors cursor-pointer"
            >
              Heatwave + High AQI
            </button>
            <button
              type="button"
              onClick={() => applyPreset("shortage")}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-100/80 hover:bg-rose-200/80 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-800 dark:text-rose-300 transition-colors cursor-pointer"
            >
              Staffing Constraint
            </button>
          </div>
        </div>

        {/* Planned Inputs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-white/90 dark:bg-slate-900/80 p-5 rounded-2xl border border-emerald-100 dark:border-slate-800 shadow-2xs">
          {/* Planned Hospital Resources */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Stethoscope className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                Planned Hospital Resources
              </h4>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              {[
                { label: "Doctors", val: doctorsAvailable, set: setDoctorsAvailable },
                { label: "Nurses", val: nursesAvailable, set: setNursesAvailable },
                { label: "Specialists", val: specialistsAvailable, set: setSpecialistsAvailable },
                { label: "Beds", val: bedsAvailable, set: setBedsAvailable },
                { label: "OPD Rooms", val: opdRoomsAvailable, set: setOpdRoomsAvailable },
              ].map((field) => (
                <div key={field.label}>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    value={field.val}
                    onChange={(e) => field.set(Number(e.target.value))}
                    className="input-control w-full py-1.5 font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Weather Forecast Parameters */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <SunMedium className="h-4 w-4 text-amber-500" />
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                Weather Forecast Inputs
              </h4>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              {[
                { label: "Temp (°C)", val: temperatureC, set: setTemperatureC, step: "0.5" },
                { label: "Humidity (%)", val: humidity, set: setHumidity, step: "1" },
                { label: "Rainfall (mm)", val: rainfallMm, set: setRainfallMm, step: "0.1" },
                { label: "AQI", val: aqi, set: setAqi, step: "1" },
                { label: "PM2.5", val: pm25, set: setPm25, step: "0.1" },
                { label: "PM10", val: pm10, set: setPm10, step: "0.1" },
              ].map((field) => (
                <div key={field.label}>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    step={field.step}
                    value={field.val}
                    onChange={(e) => field.set(Number(e.target.value))}
                    className="input-control w-full py-1.5 font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Forecast Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {result ? (
          <div className="space-y-6 animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-emerald-100/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900 text-xs sm:text-sm">
              <div>
                <span className="font-bold text-emerald-900 dark:text-emerald-200">
                  Forecast Target:
                </span>{" "}
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  {result.department} on <span className="font-mono">{result.date}</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white">
                  NORMAL
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-600 text-white">
                  FUTURE FORECAST
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Predicted Demand */}
              <div className="surface-card p-4 border-emerald-200/60 dark:border-emerald-900/40">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400 rounded-lg">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200">
                    Predicted Demand
                  </h3>
                </div>
                <p className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {result.predictedPatientCount}
                  <span className="text-xs font-medium text-slate-400 ml-1.5">
                    patients
                  </span>
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                  Operational-Aware Forecast
                </p>
              </div>

              {/* Actual Demand */}
              <div className="surface-card p-4">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 rounded-lg">
                    <UserX className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200">
                    Actual Demand
                  </h3>
                </div>
                <p className="text-base font-bold text-slate-400 dark:text-slate-500 mt-2">
                  PENDING VISIT DATA
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  Recorded post-visit
                </p>
              </div>

              {/* Anomaly Status */}
              <div className="surface-card p-4">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 rounded-lg">
                    <Thermometer className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200">
                    Anomaly Status
                  </h3>
                </div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                  Evaluated once actual intake is recorded
                </p>
              </div>

              {/* Resource Requirements */}
              <div className="surface-card p-4 border-teal-200/60 dark:border-teal-900/40">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-teal-100 text-teal-600 dark:bg-teal-900/40 dark:text-teal-400 rounded-lg">
                    <Bed className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200">
                    Required Resources
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-2 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Doctors:</span>
                    <span className="font-bold">{result.requiredDoctors}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Nurses:</span>
                    <span className="font-bold">{result.requiredNurses}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Specialists:</span>
                    <span className="font-bold">{result.requiredSpecialists}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Beds:</span>
                    <span className="font-bold">{result.requiredBeds}</span>
                  </div>
                  <div className="flex justify-between col-span-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">OPD Rooms:</span>
                    <span className="font-bold">{result.requiredOpdRooms}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SHAP Explainability Section */}
            {result.shapExplanation && (
              <div className="mt-6 bg-slate-950 border border-emerald-500/30 text-white rounded-2xl p-6 shadow-xl">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-slate-800 pb-4 mb-5 gap-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl text-white shadow-md">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">
                        Why was this prediction made?
                      </h3>
                      <p className="text-xs text-slate-400">
                        SHAP-Based Individual Prediction Explainability &amp; Impact Attribution
                      </p>
                    </div>
                  </div>
                  <div className="bg-slate-900 px-4 py-2 rounded-xl border border-emerald-500/20 text-right">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                      Predicted Demand
                    </span>
                    <span className="text-2xl font-extrabold text-emerald-400 tabular-nums">
                      {result.predictedPatientCount}{" "}
                      <span className="text-xs font-normal text-slate-300">
                        patients
                      </span>
                    </span>
                  </div>
                </div>

                {/* Narrative Explanation */}
                <div className="mb-6 p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/20 text-emerald-100 text-sm leading-relaxed font-medium">
                  {result.shapExplanation.narrative_explanation}
                </div>

                {/* Top Factors Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                  <div className="bg-slate-900/90 rounded-xl p-4 border border-emerald-500/20">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center space-x-2 mb-3">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Top Factors Increasing Demand</span>
                    </h4>
                    <ol className="space-y-2 text-xs">
                      {result.shapExplanation.top_positive_factors.map(
                        (factor, idx) => (
                          <li
                            key={factor.feature}
                            className="flex justify-between items-center bg-emerald-950/30 px-3 py-2 rounded-lg border border-emerald-500/10"
                          >
                            <span className="font-medium text-slate-200">
                              <span className="text-emerald-400 font-bold mr-2">
                                {idx + 1}.
                              </span>
                              {factor.feature_name}
                              <span className="text-slate-400 ml-1 text-[11px]">
                                ({factor.value_formatted})
                              </span>
                            </span>
                            <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[11px] tabular-nums">
                              +{factor.shap_value.toFixed(1)}
                            </span>
                          </li>
                        )
                      )}
                    </ol>
                  </div>

                  <div className="bg-slate-900/90 rounded-xl p-4 border border-rose-500/20">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center space-x-2 mb-3">
                      <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse" />
                      <span>Top Factors Decreasing Demand</span>
                    </h4>
                    {result.shapExplanation.top_negative_factors.length > 0 ? (
                      <ol className="space-y-2 text-xs">
                        {result.shapExplanation.top_negative_factors.map(
                          (factor, idx) => (
                            <li
                              key={factor.feature}
                              className="flex justify-between items-center bg-rose-950/30 px-3 py-2 rounded-lg border border-rose-500/10"
                            >
                              <span className="font-medium text-slate-200">
                                <span className="text-rose-400 font-bold mr-2">
                                  {idx + 1}.
                                </span>
                                {factor.feature_name}
                                <span className="text-slate-400 ml-1 text-[11px]">
                                  ({factor.value_formatted})
                                </span>
                              </span>
                              <span className="font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded text-[11px] tabular-nums">
                                {factor.shap_value.toFixed(1)}
                              </span>
                            </li>
                          )
                        )}
                      </ol>
                    ) : (
                      <p className="text-xs text-slate-400 italic py-2">
                        No significant negative factors identified.
                      </p>
                    )}
                  </div>
                </div>

                {/* Horizontal SHAP Contribution Bar Chart */}
                <div>
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center justify-between">
                    <span>Feature SHAP Contribution Chart</span>
                    <span className="text-[11px] font-normal text-slate-400 tabular-nums">
                      Baseline:{" "}
                      {result.shapExplanation.base_value != null
                        ? result.shapExplanation.base_value.toFixed(1)
                        : "N/A"}{" "}
                      patients
                    </span>
                  </h4>
                  <div className="space-y-2.5 bg-slate-900/70 p-4 rounded-xl border border-slate-800">
                    {[
                      ...result.shapExplanation.top_positive_factors,
                      ...result.shapExplanation.top_negative_factors,
                    ]
                      .sort(
                        (a, b) =>
                          Math.abs(b.shap_value) - Math.abs(a.shap_value)
                      )
                      .map((factor) => {
                        const maxShap = Math.max(
                          ...[
                            ...result.shapExplanation!.top_positive_factors,
                            ...result.shapExplanation!.top_negative_factors,
                          ].map((f) => Math.abs(f.shap_value)),
                          1
                        );
                        const pct = Math.min(
                          100,
                          Math.max(8, (Math.abs(factor.shap_value) / maxShap) * 100)
                        );
                        const isPos = factor.direction === "positive";

                        return (
                          <div key={factor.feature} className="space-y-1 text-xs">
                            <div className="flex justify-between text-slate-300 font-medium">
                              <span>
                                {factor.feature_name}{" "}
                                <span className="text-slate-500 font-normal">
                                  ({factor.value_formatted})
                                </span>
                              </span>
                              <span
                                className={`tabular-nums font-bold ${
                                  isPos ? "text-emerald-400" : "text-rose-400"
                                }`}
                              >
                                {isPos
                                  ? `+${factor.shap_value.toFixed(1)}`
                                  : factor.shap_value.toFixed(1)}
                              </span>
                            </div>
                            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden flex items-center">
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
          !loading &&
          !error && (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
              <TrendingUp className="h-9 w-9 mx-auto mb-2 text-emerald-400/70" />
              <p className="text-xs sm:text-sm">
                Adjust planned staffing &amp; weather inputs above or pick a preset, then click{" "}
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Forecast Demand
                </span>
                .
              </p>
            </div>
          )
        )}
      </CardContent>
    </Card>
  );
};
