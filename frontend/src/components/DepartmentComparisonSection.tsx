import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  Legend,
} from "recharts";
import { Layers } from "lucide-react";

interface DepartmentComparisonSectionProps {
  departments: string[];
}

type MetricView = "avg" | "peak" | "both";

const DeptTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="bg-slate-900/95 text-white border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1">
      <div className="font-bold text-slate-100 border-b border-slate-700/70 pb-1">
        {label}
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-indigo-300">Avg Daily Demand</span>
        <span className="font-bold tabular-nums">{row.avgDemand} pts</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-violet-300">Peak Daily Demand</span>
        <span className="font-bold tabular-nums">{row.maxDemand} pts</span>
      </div>
    </div>
  );
};

export const DepartmentComparisonSection: React.FC<DepartmentComparisonSectionProps> = ({
  departments,
}) => {
  const [view, setView] = useState<MetricView>("both");

  const deptData = [
    { department: "General Medicine", avgDemand: 345, maxDemand: 757, color: "#3b82f6" },
    { department: "Pediatrics", avgDemand: 185, maxDemand: 480, color: "#10b981" },
    { department: "Orthopedics", avgDemand: 152, maxDemand: 395, color: "#6366f1" },
    { department: "Ent", avgDemand: 128, maxDemand: 320, color: "#8b5cf6" },
    { department: "Dermatology", avgDemand: 115, maxDemand: 290, color: "#f59e0b" },
    { department: "Cardiology", avgDemand: 96, maxDemand: 245, color: "#ec4899" },
    { department: "Neurology", avgDemand: 88, maxDemand: 220, color: "#14b8a6" },
  ];

  const availableData = deptData.filter(
    (d) =>
      departments.length === 0 ||
      departments.includes(d.department) ||
      departments.includes("All Departments")
  );

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 py-4 px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-purple-100/80 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 rounded-xl">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg font-bold">
                Department Outpatient Demand Comparison
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Average vs peak daily patient intake across clinical departments
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200/70 dark:border-slate-700">
            {(
              [
                { id: "both", label: "Avg & Peak" },
                { id: "avg", label: "Average" },
                { id: "peak", label: "Peak" },
              ] as { id: MetricView; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setView(opt.id)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  view === opt.id
                    ? "bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-300 shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={availableData}
              margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#94a3b8"
                strokeOpacity={0.2}
              />
              <XAxis
                dataKey="department"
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
                content={<DeptTooltip />}
                cursor={{ fill: "rgba(148,163,184,0.12)" }}
              />
              {view === "both" && (
                <Legend wrapperStyle={{ paddingTop: "8px", fontSize: "12px" }} />
              )}
              {(view === "avg" || view === "both") && (
                <Bar
                  dataKey="avgDemand"
                  name="Avg Daily Demand"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                >
                  {view === "avg" &&
                    availableData.map((entry, index) => (
                      <Cell key={`avg-${index}`} fill={entry.color} />
                    ))}
                </Bar>
              )}
              {(view === "peak" || view === "both") && (
                <Bar
                  dataKey="maxDemand"
                  name="Peak Daily Demand"
                  fill="#a855f7"
                  radius={[6, 6, 0, 0]}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};
