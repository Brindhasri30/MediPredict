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
import { Bed, Sparkles } from "lucide-react";
import type { ResourceRecord } from "@/types/api";

interface ResourceSectionProps {
  resources: ResourceRecord[];
  loading: boolean;
  error: string | null;
  selectedDept: string;
}

const ResourceTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  const avail = payload.find((p: any) => p.dataKey === "Available")?.value ?? 0;
  const req = payload.find((p: any) => p.dataKey === "Required")?.value ?? 0;
  const gap = avail - req;

  return (
    <div className="bg-slate-900/95 text-white border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1">
      <div className="font-bold text-slate-200 border-b border-slate-700/70 pb-1">
        {label}
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-teal-300">Available</span>
        <span className="font-bold tabular-nums">{avail}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-indigo-300">Required</span>
        <span className="font-bold tabular-nums">{req}</span>
      </div>
      <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
        <span className="text-slate-400">Net Balance</span>
        <span
          className={`font-bold tabular-nums ${
            gap < 0 ? "text-rose-400" : "text-emerald-400"
          }`}
        >
          {gap > 0 ? `+${gap}` : gap}
        </span>
      </div>
    </div>
  );
};

export const ResourceSection: React.FC<ResourceSectionProps> = ({
  resources,
  loading,
  error,
  selectedDept,
}) => {
  const latestRec = resources.length > 0 ? resources[0] : null;

  const comparisonData = latestRec
    ? [
        {
          name: "Doctors",
          Available: latestRec.doctors_available,
          Required: latestRec.required_doctors,
          status: latestRec.doctor_status,
        },
        {
          name: "Nurses",
          Available: latestRec.nurses_available,
          Required: latestRec.required_nurses,
          status: latestRec.nurse_status,
        },
        {
          name: "Specialists",
          Available: latestRec.specialists_available,
          Required: latestRec.required_specialists,
          status: latestRec.specialist_status,
        },
        {
          name: "Beds",
          Available: latestRec.beds_available,
          Required: latestRec.required_beds,
          status: latestRec.bed_status,
        },
        {
          name: "OPD Rooms",
          Available: latestRec.opd_rooms_available,
          Required: latestRec.required_opd_rooms,
          status: latestRec.opd_room_status,
        },
      ]
    : [];

  const getStatusBadge = (status?: string) => {
    if (!status) return null;
    const upper = status.toUpperCase();
    const isShortage = upper.includes("SHORTAGE") || upper.includes("CRITICAL");
    return (
      <span
        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
          isShortage
            ? "bg-rose-100/90 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60"
            : "bg-emerald-100/90 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60"
        }`}
      >
        {status}
      </span>
    );
  };

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 py-4 px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-teal-100/80 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400 rounded-xl">
              <Bed className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg font-bold">
                Resource Optimization
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Available vs required capacity for{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {latestRec?.department || selectedDept}
                </span>
                {latestRec?.date ? ` (${latestRec.date})` : ""}
              </p>
            </div>
          </div>

          {latestRec && getStatusBadge(latestRec.overall_resource_status)}
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {loading ? (
          <div className="h-64 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
        ) : error ? (
          <div className="p-6 text-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900">
            <p className="text-sm font-semibold">Unable to load resource data.</p>
            <p className="text-xs mt-1 opacity-80">{error}</p>
          </div>
        ) : !latestRec ? (
          <div className="py-16 text-center text-slate-400 dark:text-slate-500 text-sm">
            No resource optimization records found for the selected department.
          </div>
        ) : (
          <div className="space-y-5">
            {/* Per-resource capacity bars */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {comparisonData.map((item) => {
                const gap = item.Available - item.Required;
                const pct =
                  item.Required > 0
                    ? Math.min(100, Math.round((item.Available / item.Required) * 100))
                    : 100;
                const isShort = gap < 0;

                return (
                  <div
                    key={item.name}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
                        {item.name}
                      </span>
                      <span
                        className={`font-bold tabular-nums ${
                          isShort
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {gap > 0 ? `+${gap}` : gap}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {item.Available}
                      <span className="text-xs font-medium text-slate-400">
                        /{item.Required}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isShort ? "bg-rose-500" : "bg-teal-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Chart: Available vs Required */}
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={comparisonData}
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
                    content={<ResourceTooltip />}
                    cursor={{ fill: "rgba(148,163,184,0.12)" }}
                  />
                  <Legend wrapperStyle={{ paddingTop: "8px", fontSize: "12px" }} />
                  <Bar
                    dataKey="Available"
                    fill="#0d9488"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="Required"
                    fill="#6366f1"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Recommendation Box */}
            {latestRec.resource_recommendation && (
              <div className="p-3.5 bg-teal-50/70 dark:bg-teal-950/25 rounded-xl border border-teal-200/70 dark:border-teal-900/50 text-xs text-teal-950 dark:text-teal-200 flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold uppercase tracking-wider text-[10px] text-teal-700 dark:text-teal-400 block mb-0.5">
                    Allocation Recommendation
                  </span>
                  <p className="leading-relaxed">{latestRec.resource_recommendation}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
