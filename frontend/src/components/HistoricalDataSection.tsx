import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Button } from "./ui/button";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Database,
  Users,
  Activity,
  Stethoscope,
  HeartPulse,
  Bed,
  DoorOpen,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { hospitalApi } from "../api/hospitalApi";
import type { HospitalDailyData, HospitalSummary } from "../types/api";

interface HistoricalDataSectionProps {
  selectedDept: string;
  startDate: string;
  endDate: string;
}

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-slate-900/95 text-white border border-slate-700/80 rounded-xl px-3.5 py-2 shadow-xl text-xs space-y-1">
      <div className="font-mono font-semibold text-slate-200">{label}</div>
      {payload.map((entry: any) => (
        <div key={entry.name} className="flex justify-between gap-4">
          <span className="text-slate-300">{entry.name}</span>
          <span className="font-bold tabular-nums">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

export function HistoricalDataSection({
  selectedDept,
  startDate,
  endDate,
}: HistoricalDataSectionProps) {
  const [data, setData] = useState<HospitalDailyData[]>([]);
  const [summary, setSummary] = useState<HospitalSummary | null>(null);

  const [page, setPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const size = 50;

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(
    async (currentPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const filters = {
          department: selectedDept,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        };

        const [dataResponse, summaryResponse] = await Promise.all([
          hospitalApi.getHospitalData({ ...filters, page: currentPage, size }),
          hospitalApi.getHospitalDataSummary(filters),
        ]);

        setData(dataResponse.content);
        setTotalPages(dataResponse.totalPages);
        setSummary(summaryResponse);
      } catch (err) {
        console.error(err);
        setError("Unable to load hospital operational data.");
      } finally {
        setLoading(false);
      }
    },
    [selectedDept, startDate, endDate, size]
  );

  useEffect(() => {
    fetchData(page);
  }, [fetchData, page]);

  useEffect(() => {
    setPage(0);
  }, [selectedDept, startDate, endDate]);

  const handleNextPage = () => {
    if (page < totalPages - 1) setPage((p) => p + 1);
  };

  const handlePrevPage = () => {
    if (page > 0) setPage((p) => p - 1);
  };

  if (loading && data.length === 0) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse"
            />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center h-48 border border-rose-200 dark:border-rose-900 rounded-2xl bg-rose-50 dark:bg-rose-950/30 p-6">
        <p className="text-rose-700 dark:text-rose-300 mb-4 font-semibold text-sm">
          {error}
        </p>
        <Button onClick={() => fetchData(page)} variant="outline" size="sm">
          Retry
        </Button>
      </div>
    );
  }

  if (!loading && data.length === 0) {
    return (
      <div className="flex justify-center items-center h-48 surface-card">
        <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
          No hospital data available for the selected filters.
        </p>
      </div>
    );
  }

  const lineChartData = data.slice().sort((a, b) => a.date.localeCompare(b.date));

  const resourceData = summary
    ? [
        { name: "Doctors", value: Math.round(summary.avgDoctors) },
        { name: "Nurses", value: Math.round(summary.avgNurses) },
        { name: "Beds", value: Math.round(summary.avgBeds) },
        { name: "OPD Rooms", value: Math.round(summary.avgOpdRooms) },
      ]
    : [];

  const summaryKpis = summary
    ? [
        {
          label: "Total Records",
          value: summary.totalRecords.toLocaleString(),
          icon: Database,
          color: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50",
        },
        {
          label: "Total Patients",
          value: summary.totalPatients.toLocaleString(),
          icon: Users,
          color: "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50",
        },
        {
          label: "Avg Patients",
          value: Math.round(summary.avgPatients).toLocaleString(),
          icon: Activity,
          color: "text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50",
        },
        {
          label: "Avg Doctors",
          value: summary.avgDoctors.toFixed(1),
          icon: Stethoscope,
          color: "text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50",
        },
        {
          label: "Avg Nurses",
          value: summary.avgNurses.toFixed(1),
          icon: HeartPulse,
          color: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50",
        },
        {
          label: "Avg Beds",
          value: summary.avgBeds.toFixed(1),
          icon: Bed,
          color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50",
        },
        {
          label: "Avg OPD Rooms",
          value: summary.avgOpdRooms.toFixed(1),
          icon: DoorOpen,
          color: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {summaryKpis.map((kpi) => (
            <div
              key={kpi.label}
              className="surface-card p-4 flex flex-col justify-between gap-2 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-tight">
                  {kpi.label}
                </span>
                <span className={`p-1.5 rounded-lg shrink-0 ${kpi.color}`}>
                  <kpi.icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {kpi.value}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 py-4 px-6">
            <CardTitle className="text-base font-bold">
              Historical Outpatient Visits
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={lineChartData}
                margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="histVisits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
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
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="patientCount"
                  name="Patient Count"
                  stroke="#4f46e5"
                  strokeWidth={2.2}
                  fill="url(#histVisits)"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 py-4 px-6">
            <CardTitle className="text-base font-bold">
              Historical Resource Availability
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={resourceData}
                margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#94a3b8"
                  strokeOpacity={0.2}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<ChartTooltip />}
                  cursor={{ fill: "rgba(148,163,184,0.12)" }}
                />
                <Bar
                  dataKey="value"
                  name="Average Available"
                  fill="#0ea5e9"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100 dark:border-slate-800 py-4 px-6 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-bold">
            Hospital Operational Records
          </CardTitle>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Page {page + 1} / {Math.max(1, totalPages)}
          </span>
        </CardHeader>
        <CardContent className="p-6">
          <div className="overflow-x-auto max-h-[520px] rounded-xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-800/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 font-bold uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Patients</th>
                  <th className="px-4 py-3 text-right">Doctors</th>
                  <th className="px-4 py-3 text-right">Nurses</th>
                  <th className="px-4 py-3 text-right">Specialists</th>
                  <th className="px-4 py-3 text-right">Beds</th>
                  <th className="px-4 py-3 text-right">OPD Rooms</th>
                  <th className="px-4 py-3 text-right">Temp (°C)</th>
                  <th className="px-4 py-3 text-right">Humidity</th>
                  <th className="px-4 py-3 text-right">Rain (mm)</th>
                  <th className="px-4 py-3 text-right">AQI</th>
                  <th className="px-4 py-3 text-right">PM2.5</th>
                  <th className="px-4 py-3 text-right">PM10</th>
                  <th className="px-4 py-3 text-center">Holiday</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 tabular-nums">
                {data.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {row.date}
                    </td>
                    <td className="px-4 py-2.5 font-semibold whitespace-nowrap text-slate-900 dark:text-white">
                      {row.department}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-indigo-600 dark:text-indigo-400">
                      {row.patientCount}
                    </td>
                    <td className="px-4 py-2.5 text-right">{row.doctorsAvailable}</td>
                    <td className="px-4 py-2.5 text-right">{row.nursesAvailable}</td>
                    <td className="px-4 py-2.5 text-right">{row.specialistsAvailable}</td>
                    <td className="px-4 py-2.5 text-right">{row.bedsAvailable}</td>
                    <td className="px-4 py-2.5 text-right">{row.opdRoomsAvailable}</td>
                    <td className="px-4 py-2.5 text-right">{row.temperatureC}</td>
                    <td className="px-4 py-2.5 text-right">{row.humidity}%</td>
                    <td className="px-4 py-2.5 text-right">{row.rainfallMm}</td>
                    <td className="px-4 py-2.5 text-right">
                      <span
                        className={`px-1.5 py-0.5 rounded font-semibold ${
                          row.aqi > 150
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            : row.aqi > 100
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                            : "text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {row.aqi}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">{row.pm25}</td>
                    <td className="px-4 py-2.5 text-right">{row.pm10}</td>
                    <td className="px-4 py-2.5 text-center">
                      {row.holiday === 1 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          Holiday
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mt-4 pt-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Showing page <span className="font-semibold text-slate-800 dark:text-slate-200">{page + 1}</span> of{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">{Math.max(1, totalPages)}</span>
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrevPage}
                disabled={page === 0 || loading}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNextPage}
                disabled={page >= totalPages - 1 || loading}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
