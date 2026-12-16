import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { mlApi } from "@/api/mlApi";
import type { PredictionResult, ShapExplanation } from "@/types/api";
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
  Activity,
  User,
  Building2,
  CheckCircle2,
  Layers,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  AlertTriangle,
} from "lucide-react";

type PlannerMode = "scenario" | "historical";

interface UnifiedForecastPlannerProps {
  selectedDept: string;
  departments?: string[];
  startDate?: string;
}

const GROUP_ICONS: Record<string, React.ReactNode> = {
  "Recent Demand Trend": <TrendingUp className="h-4 w-4 text-indigo-400" />,
  "Calendar & Seasonality": <Calendar className="h-4 w-4 text-amber-400" />,
  "Weather & Environment": <SunMedium className="h-4 w-4 text-emerald-400" />,
  "Department Baseline": <Building2 className="h-4 w-4 text-violet-400" />,
};

const GROUP_DISPLAY_NAMES: Record<string, string> = {
  "Recent Demand Trend": "Recent Patient Trend",
  "Calendar & Seasonality": "Day & Season",
  "Weather & Environment": "Weather & Air Quality",
  "Department Baseline": "Clinic Baseline",
};

export const UnifiedForecastPlanner: React.FC<UnifiedForecastPlannerProps> = ({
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
  startDate = "2026-05-15",
}) => {
  const getTomorrowDateStr = (): string => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  };

  const [mode, setMode] = useState<PlannerMode>("scenario");
  const [dept, setDept] = useState<string>(initialDept || "General Medicine");
  const [targetDate, setTargetDate] = useState<string>(getTomorrowDateStr());
  const [showInputs, setShowInputs] = useState<boolean>(true);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState<boolean>(false);
  const [showAllFactors, setShowAllFactors] = useState<boolean>(false);

  // Planned Hospital Resources (used in Plan Upcoming Shift mode)
  const [doctorsAvailable, setDoctorsAvailable] = useState<number>(14);
  const [nursesAvailable, setNursesAvailable] = useState<number>(28);
  const [specialistsAvailable, setSpecialistsAvailable] = useState<number>(6);
  const [bedsAvailable, setBedsAvailable] = useState<number>(85);
  const [opdRoomsAvailable, setOpdRoomsAvailable] = useState<number>(10);

  // Expected Weather Inputs
  const [temperatureC, setTemperatureC] = useState<number>(29.5);
  const [humidity, setHumidity] = useState<number>(75.0);
  const [rainfallMm, setRainfallMm] = useState<number>(2.0);
  const [aqi, setAqi] = useState<number>(70);
  const [pm25, setPm25] = useState<number>(25.0);
  const [pm10, setPm10] = useState<number>(50.0);

  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [shapExplanation, setShapExplanation] = useState<ShapExplanation | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialDept) {
      setDept(initialDept);
    }
  }, [initialDept]);

  useEffect(() => {
    if (mode !== "historical") return;
    const evalDate = startDate || "2026-05-15";
    setTargetDate(evalDate);
    setResult(null);
    setShapExplanation(null);
    setError(null);

    if (!evalDate || !dept) return;
    mlApi
      .getPredictionResult({ date: evalDate, department: dept })
      .then((res: PredictionResult) => {
        if (res && res.predictedPatientCount !== undefined) {
          setResult(res);
          if (res.shapExplanation) {
            setShapExplanation(res.shapExplanation);
          } else {
            mlApi
              .getPredictionExplanation({ date: evalDate, department: dept })
              .then((exp) => setShapExplanation(exp))
              .catch(() => {});
          }
        }
      })
      .catch(() => {});
  }, [mode, startDate, dept]);

  const switchMode = (nextMode: PlannerMode) => {
    setMode(nextMode);
    setResult(null);
    setShapExplanation(null);
    setError(null);
    if (nextMode === "scenario") {
      setTargetDate(getTomorrowDateStr());
    } else {
      setTargetDate(startDate || "2026-05-15");
    }
  };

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

  const runScenarioForecast = async (dateToRun: string, deptToRun: string) => {
    if (!dateToRun || !deptToRun) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setShapExplanation(null);

    try {
      const forecast = await mlApi.generateFutureForecast({
        forecastDate: dateToRun,
        department: deptToRun,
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
      if (forecast.shapExplanation) {
        setShapExplanation(forecast.shapExplanation);
      }
    } catch (err: any) {
      let msg = err.message || "Unable to estimate patient demand right now.";
      if (msg.includes("500") || msg.includes("Failed to connect")) {
        msg = "The planning service is currently unavailable. Please try again shortly.";
      } else if (msg.includes("Insufficient historical data")) {
        msg = "Not enough past clinic records to estimate demand for this date.";
      } else if (msg.includes("missing")) {
        msg = "Please verify all required shift and date inputs.";
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const runHistoricalPrediction = async (dateToRun: string, deptToRun: string) => {
    if (!dateToRun || !deptToRun) return;
    setLoading(true);
    setError(null);
    setShapExplanation(null);

    try {
      const prediction = await mlApi.generatePrediction({
        date: dateToRun,
        department: deptToRun,
      });
      setResult(prediction);
      if (prediction.shapExplanation) {
        setShapExplanation(prediction.shapExplanation);
      } else {
        const exp = await mlApi.getPredictionExplanation({
          date: dateToRun,
          department: deptToRun,
        });
        setShapExplanation(exp);
      }
    } catch (err: any) {
      setError(err.message || "Unable to check records for this date.");
    } finally {
      setLoading(false);
    }
  };

  const handleRun = () => {
    if (mode === "scenario") {
      runScenarioForecast(targetDate, dept);
    } else {
      runHistoricalPrediction(targetDate, dept);
    }
  };

  const handleForecastTomorrow = () => {
    const tomorrowStr = getTomorrowDateStr();
    setMode("scenario");
    setTargetDate(tomorrowStr);
    runScenarioForecast(tomorrowStr, dept);
  };

  const activeExplanation = shapExplanation || result?.shapExplanation || null;

  const resourceGaps =
    result && mode === "scenario"
      ? [
          {
            label: "Doctors",
            planned: doctorsAvailable,
            required: result.requiredDoctors ?? 0,
          },
          {
            label: "Nurses",
            planned: nursesAvailable,
            required: result.requiredNurses ?? 0,
          },
          {
            label: "Specialists",
            planned: specialistsAvailable,
            required: result.requiredSpecialists ?? 0,
          },
          {
            label: "Beds",
            planned: bedsAvailable,
            required: result.requiredBeds ?? 0,
          },
          {
            label: "OPD Rooms",
            planned: opdRoomsAvailable,
            required: result.requiredOpdRooms ?? 0,
          },
        ]
      : [];

  const shortfalls = resourceGaps.filter((g) => g.planned < g.required);

  return (
    <Card className="w-full overflow-hidden border-indigo-200/70 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-50/40 via-white to-emerald-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/20">
      <CardHeader className="border-b border-slate-200/70 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-gradient-to-br from-indigo-600 to-teal-600 text-white rounded-xl shadow-sm shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg sm:text-xl font-extrabold gradient-text">
                Outpatient Shift &amp; Demand Planner
              </CardTitle>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Estimate expected patient visits, verify staffing &amp; bed readiness, and see what is driving demand
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full xl:w-auto">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200/80 dark:border-slate-700">
              <button
                type="button"
                onClick={() => switchMode("scenario")}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  mode === "scenario"
                    ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-sm"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Plan Upcoming Shift
              </button>
              <button
                type="button"
                onClick={() => switchMode("historical")}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  mode === "historical"
                    ? "bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-sm"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Check Past Date
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">
                Clinic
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
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="input-control font-mono"
              />
            </div>

            <Button
              onClick={handleRun}
              disabled={loading || !targetDate || !dept}
              className={
                mode === "scenario"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : ""
              }
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Calculating...
                </>
              ) : mode === "scenario" ? (
                "Estimate Demand"
              ) : (
                "Check Date"
              )}
            </Button>

            <Button
              onClick={handleForecastTomorrow}
              disabled={loading || !dept}
              variant="outline"
            >
              <Calendar className="h-4 w-4" />
              Plan Tomorrow
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5 space-y-6">
        {mode === "scenario" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowInputs((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>
                  {showInputs ? "Hide" : "Adjust"} Planned Staffing, Beds &amp; Weather
                </span>
                {showInputs ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Quick Scenarios:
                </span>
                <button
                  type="button"
                  onClick={() => applyPreset("normal")}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  Normal Day
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("heatwave")}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100/80 hover:bg-amber-200/80 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 transition-colors cursor-pointer"
                >
                  Heatwave / Poor Air
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("shortage")}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-100/80 hover:bg-rose-200/80 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-800 dark:text-rose-300 transition-colors cursor-pointer"
                >
                  Low Staffing
                </button>
              </div>
            </div>

            {showInputs && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-white/90 dark:bg-slate-900/80 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <Stethoscope className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                      Your Planned Shift Capacity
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

                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <SunMedium className="h-4 w-4 text-amber-500" />
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                      Expected Local Weather
                    </h4>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    {[
                      { label: "Temp (°C)", val: temperatureC, set: setTemperatureC, step: "0.5" },
                      { label: "Humidity (%)", val: humidity, set: setHumidity, step: "1" },
                      { label: "Rainfall (mm)", val: rainfallMm, set: setRainfallMm, step: "0.1" },
                      { label: "Air Quality (AQI)", val: aqi, set: setAqi, step: "1" },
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
            )}
          </div>
        )}

        {error && (
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Unable to Complete Estimate</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {result ? (
          <div className="space-y-6 animate-slide-up">
            {/* Plain-Language Capacity Readiness Banner */}
            {mode === "scenario" ? (
              shortfalls.length > 0 ? (
                <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-rose-900 dark:text-rose-200">
                        Action Needed for {result.department} on{" "}
                        <span className="font-mono">{result.date}</span>
                      </p>
                      <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                        Your planned capacity is short by{" "}
                        {shortfalls
                          .map((s) => `${s.required - s.planned} ${s.label}`)
                          .join(", ")}{" "}
                        for an estimated{" "}
                        <span className="font-bold">
                          {result.predictedPatientCount} outpatient visits
                        </span>
                        .
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-rose-600 text-white shrink-0 self-start sm:self-center">
                    SHORTAGE RISK
                  </span>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                        Shift Capacity Ready for {result.department} on{" "}
                        <span className="font-mono">{result.date}</span>
                      </p>
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                        Your planned staff, beds, and OPD rooms cover the expected{" "}
                        <span className="font-bold">
                          {result.predictedPatientCount} outpatient visits
                        </span>
                        .
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-600 text-white shrink-0 self-start sm:self-center">
                    CAPACITY READY
                  </span>
                </div>
              )
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-xl border border-indigo-200/70 dark:border-indigo-900/50 text-xs sm:text-sm">
                <div>
                  <span className="font-bold text-indigo-950 dark:text-indigo-200">
                    Clinic Summary:
                  </span>{" "}
                  <span className="text-slate-700 dark:text-slate-300 font-medium">
                    {result.department} on{" "}
                    <span className="font-mono">{result.date}</span>
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-600 text-white">
                  DATE CHECK
                </span>
              </div>
            )}

            {/* 4 KPI Result Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="surface-card p-4">
                <div className="flex items-center space-x-2.5 mb-2">
                  <div className="p-2 bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 rounded-lg">
                    <Activity className="h-4 w-4" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200">
                    Expected Visits
                  </h3>
                </div>
                <p className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {result.predictedPatientCount}
                  <span className="text-xs font-medium text-slate-400 ml-1.5">
                    patients
                  </span>
                </p>
                <p className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1 font-medium">
                  Estimated daily outpatient load
                </p>
              </div>

              <div className="surface-card p-4">
                <div className="flex items-center space-x-2.5 mb-2">
                  <div className="p-2 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 rounded-lg">
                    {result.actualPatientCount != null ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <UserX className="h-4 w-4" />
                    )}
                  </div>
                  <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200">
                    Recorded Arrivals
                  </h3>
                </div>
                {result.actualPatientCount != null ? (
                  <>
                    <p className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {result.actualPatientCount}
                      <span className="text-xs font-medium text-slate-400 ml-1.5">
                        patients
                      </span>
                    </p>
                    {result.predictionError != null && (
                      <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                        Difference: {result.predictionError > 0 ? "+" : ""}
                        {result.predictionError}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-sm font-bold text-slate-400 dark:text-slate-500 mt-2">
                      UPCOMING SHIFT
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                      Actual count recorded after clinic closes
                    </p>
                  </>
                )}
              </div>

              <div
                className={`surface-card p-4 ${
                  result.anomalyLabel === "PATIENT_SURGE"
                    ? "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900"
                    : result.anomalyLabel === "PATIENT_DROP"
                    ? "bg-amber-50/70 dark:bg-amber-950/25 border-amber-200 dark:border-amber-900"
                    : ""
                }`}
              >
                <div className="flex items-center space-x-2.5 mb-2">
                  <div
                    className={`p-2 rounded-lg ${
                      result.anomalyLabel === "PATIENT_SURGE"
                        ? "bg-rose-100 text-rose-600"
                        : result.anomalyLabel === "PATIENT_DROP"
                        ? "bg-amber-100 text-amber-600"
                        : "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
                    }`}
                  >
                    <Thermometer className="h-4 w-4" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200">
                    Surge Alert
                  </h3>
                </div>
                {result.anomalyLabel &&
                !result.anomalyLabel.includes("NOT AVAILABLE") ? (
                  <>
                    <p className="text-lg font-extrabold text-slate-900 dark:text-white mt-1">
                      {result.anomalyLabel === "PATIENT_SURGE"
                        ? "Unusual Surge"
                        : result.anomalyLabel === "PATIENT_DROP"
                        ? "Unusual Drop"
                        : "Normal Volume"}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Level: {result.severity}
                    </p>
                  </>
                ) : (
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    Checked automatically once actual arrivals are logged
                  </p>
                )}
              </div>

              <div className="surface-card p-4">
                <div className="flex items-center space-x-2.5 mb-2">
                  <div className="p-2 bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400 rounded-lg">
                    <Bed className="h-4 w-4" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200">
                    {mode === "scenario" ? "Needed vs Planned" : "Recommended Staffing"}
                  </h3>
                </div>
                {mode === "scenario" ? (
                  <div className="space-y-1 text-xs tabular-nums">
                    {resourceGaps.map((g) => {
                      const diff = g.planned - g.required;
                      return (
                        <div key={g.label} className="flex items-center justify-between">
                          <span className="text-slate-500 dark:text-slate-400">
                            {g.label}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-800 dark:text-slate-100">
                              {g.required} needed
                            </span>
                            <span
                              className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                diff < 0
                                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              }`}
                            >
                              {diff >= 0 ? `+${diff} ok` : `${diff} short`}
                            </span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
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
                  </div>
                )}
              </div>
            </div>

            {/* Plain-Language Drivers Panel (with optional Technical SHAP view) */}
            {activeExplanation && (
              <div className="bg-slate-950 border border-indigo-500/30 text-white rounded-2xl p-6 shadow-xl space-y-5">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-slate-800 pb-4 gap-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2.5 bg-gradient-to-r from-indigo-500 to-teal-500 rounded-xl text-white shadow-md">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-emerald-300">
                        Why Is Patient Volume Estimated at {activeExplanation.prediction}?
                      </h3>
                      <p className="text-xs text-slate-400">
                        Plain-language breakdown of recent clinic trends, calendar patterns, and weather
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowTechnicalDetails((v) => !v)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-colors cursor-pointer"
                    >
                      {showTechnicalDetails ? "Hide Technical Details" : "Technical Details"}
                    </button>
                  </div>
                </div>

                {/* Plain-language Narrative */}
                <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/20 text-indigo-100 text-sm leading-relaxed font-medium">
                  {activeExplanation.narrative_explanation}
                </div>

                {/* Driver Group Summary */}
                {activeExplanation.feature_groups &&
                  activeExplanation.feature_groups.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Layers className="h-4 w-4 text-indigo-400" />
                        <span>What Influenced This Estimate</span>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {activeExplanation.feature_groups.map((group) => {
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
                              <div className="flex items-center justify-between mb-1.5 gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {GROUP_ICONS[group.name] || (
                                    <Sparkles className="h-4 w-4" />
                                  )}
                                  <span className="text-xs font-bold text-slate-200 truncate">
                                    {GROUP_DISPLAY_NAMES[group.name] || group.name}
                                  </span>
                                </div>
                                <span
                                  className={`text-xs font-extrabold px-2 py-0.5 rounded tabular-nums shrink-0 ${
                                    isPos
                                      ? "text-emerald-400 bg-emerald-500/10"
                                      : "text-rose-400 bg-rose-500/10"
                                  }`}
                                >
                                  {isPos
                                    ? `+${group.shap_sum.toFixed(1)}`
                                    : group.shap_sum.toFixed(1)}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 truncate">
                                Main factor:{" "}
                                <span className="text-slate-300 font-medium">
                                  {group.top_feature}
                                </span>
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                {/* Top Factors Raising vs Lowering Demand */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-slate-900/90 rounded-xl p-4 border border-emerald-500/20">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2 mb-3">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Factors Raising Patient Volume</span>
                    </h4>
                    <ol className="space-y-2 text-xs">
                      {activeExplanation.top_positive_factors.map((factor, idx) => (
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
                            +{factor.shap_value.toFixed(1)} pts
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="bg-slate-900/90 rounded-xl p-4 border border-rose-500/20">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-2 mb-3">
                      <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse" />
                      <span>Factors Lowering Patient Volume</span>
                    </h4>
                    {activeExplanation.top_negative_factors.length > 0 ? (
                      <ol className="space-y-2 text-xs">
                        {activeExplanation.top_negative_factors.map(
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
                                {factor.shap_value.toFixed(1)} pts
                              </span>
                            </li>
                          )
                        )}
                      </ol>
                    ) : (
                      <p className="text-xs text-slate-400 italic py-2">
                        No notable downward factors identified.
                      </p>
                    )}
                  </div>
                </div>

                {/* Optional Technical SHAP Breakdown */}
                {showTechnicalDetails && (
                  <div className="space-y-4 pt-3 border-t border-slate-800 animate-slide-down">
                    {activeExplanation.base_value != null &&
                      activeExplanation.shap_sum != null && (
                        <div className="p-4 bg-slate-900/70 border border-slate-800 rounded-xl">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                              <span>Additive SHAP Attribution Check</span>
                            </span>
                            <span className="text-[11px] text-emerald-400 font-semibold bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                              Baseline + Net SHAP = Prediction
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center tabular-nums">
                            <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800">
                              <span className="text-[11px] text-slate-400 block">
                                Baseline (E[y])
                              </span>
                              <span className="text-base font-bold text-slate-200">
                                {activeExplanation.base_value.toFixed(1)}
                              </span>
                            </div>
                            <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800">
                              <span className="text-[11px] text-slate-400 block">
                                Net SHAP (∑φ)
                              </span>
                              <span
                                className={`text-base font-bold ${
                                  activeExplanation.shap_sum >= 0
                                    ? "text-emerald-400"
                                    : "text-rose-400"
                                }`}
                              >
                                {activeExplanation.shap_sum >= 0 ? "+" : ""}
                                {activeExplanation.shap_sum.toFixed(1)}
                              </span>
                            </div>
                            <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800">
                              <span className="text-[11px] text-slate-400 block">
                                Exact Sum
                              </span>
                              <span className="text-base font-bold text-indigo-300">
                                {(
                                  activeExplanation.base_value +
                                  activeExplanation.shap_sum
                                ).toFixed(1)}
                              </span>
                            </div>
                            <div className="bg-indigo-950/60 p-2.5 rounded-lg border border-indigo-500/30">
                              <span className="text-[11px] text-indigo-300 block">
                                Final Prediction
                              </span>
                              <span className="text-base font-extrabold text-white">
                                {activeExplanation.prediction} pts
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                    <div className="space-y-2.5">
                      <div className="flex justify-between items-center text-xs text-slate-400 font-semibold">
                        <span>SHAP Contribution Bars</span>
                        {activeExplanation.all_factors &&
                          activeExplanation.all_factors.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setShowAllFactors((v) => !v)}
                              className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 text-xs font-medium cursor-pointer"
                            >
                              <span>
                                {showAllFactors
                                  ? "Show Top Drivers"
                                  : `Show All ${activeExplanation.all_factors.length} Features`}
                              </span>
                              {showAllFactors ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                      </div>

                      <div className="space-y-2.5 bg-slate-900/70 p-4 rounded-xl border border-slate-800 max-h-80 overflow-y-auto">
                        {(showAllFactors && activeExplanation.all_factors
                          ? activeExplanation.all_factors
                          : [
                              ...activeExplanation.top_positive_factors,
                              ...activeExplanation.top_negative_factors,
                            ]
                        )
                          .slice()
                          .sort(
                            (a, b) =>
                              Math.abs(b.shap_value) - Math.abs(a.shap_value)
                          )
                          .map((factor) => {
                            const pool =
                              activeExplanation.all_factors &&
                              activeExplanation.all_factors.length > 0
                                ? activeExplanation.all_factors
                                : [
                                    ...activeExplanation.top_positive_factors,
                                    ...activeExplanation.top_negative_factors,
                                  ];
                            const maxShap = Math.max(
                              ...pool.map((f) => Math.abs(f.shap_value)),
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
                                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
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
            )}
          </div>
        ) : (
          !loading &&
          !error && (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
              <TrendingUp className="h-9 w-9 mx-auto mb-2 text-indigo-400/70" />
              <p className="text-xs sm:text-sm">
                {mode === "scenario"
                  ? "Review your planned staffing and weather above, then click Plan Tomorrow or Estimate Demand."
                  : "Choose a clinic and past date, then click Check Date to see expected vs recorded visits."}
              </p>
            </div>
          )
        )}
      </CardContent>
    </Card>
  );
};
