import React, { useState, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";
import type { ResourcePriorityRecord } from "@/types/api";

interface ResourcePrioritySectionProps {
  priorities: ResourcePriorityRecord[];
  loading: boolean;
  error: string | null;
}

type PriorityFilter = "ALL" | "CRITICAL" | "HIGH" | "MEDIUM";

export const ResourcePrioritySection: React.FC<ResourcePrioritySectionProps> = ({
  priorities,
  loading,
  error,
}) => {
  const [levelFilter, setLevelFilter] = useState<PriorityFilter>("ALL");

  const counts = useMemo(
    () => ({
      ALL: priorities.length,
      CRITICAL: priorities.filter((p) => p.priority_level?.toUpperCase() === "CRITICAL").length,
      HIGH: priorities.filter((p) => p.priority_level?.toUpperCase() === "HIGH").length,
      MEDIUM: priorities.filter((p) => p.priority_level?.toUpperCase() === "MEDIUM").length,
    }),
    [priorities]
  );

  const filtered = useMemo(() => {
    if (levelFilter === "ALL") return priorities;
    return priorities.filter((p) => p.priority_level?.toUpperCase() === levelFilter);
  }, [priorities, levelFilter]);

  const getPriorityBadge = (level: string) => {
    switch (level.toUpperCase()) {
      case "CRITICAL":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            CRITICAL
          </span>
        );
      case "HIGH":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            HIGH
          </span>
        );
      case "MEDIUM":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60">
            MEDIUM
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            LOW
          </span>
        );
    }
  };

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 py-4 px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-rose-100/80 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 rounded-xl">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg font-bold">
                Resource Priority &amp; Actionable Allocations
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Department shortage rankings and recommended staffing/bed shifts
              </p>
            </div>
          </div>

          <div className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200/70 dark:border-slate-700">
            {(["ALL", "CRITICAL", "HIGH", "MEDIUM"] as PriorityFilter[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer tabular-nums ${
                  levelFilter === lvl
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {lvl} ({counts[lvl]})
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {loading ? (
          <div className="space-y-2.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900">
            <p className="text-sm font-semibold">Unable to load priority data.</p>
            <p className="text-xs mt-1 opacity-80">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center text-slate-400 dark:text-slate-500 text-sm">
            No resource priority shortages match the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-xs text-left text-slate-600 dark:text-slate-300">
              <thead className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-bold">Priority</th>
                  <th className="py-3 px-4 font-bold">Date</th>
                  <th className="py-3 px-4 font-bold">Department</th>
                  <th className="py-3 px-4 font-bold">Resource</th>
                  <th className="py-3 px-4 font-bold text-center">Shortage</th>
                  <th className="py-3 px-4 font-bold">Recommended Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.slice(0, 15).map((p, idx) => (
                  <tr
                    key={`${p.date}-${p.department}-${p.resource_name}-${idx}`}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getPriorityBadge(p.priority_level)}
                    </td>
                    <td className="py-3 px-4 font-mono whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {p.date}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {p.department}
                    </td>
                    <td className="py-3 px-4 capitalize whitespace-nowrap">
                      {p.resource_name?.replace(/_/g, " ")}
                    </td>
                    <td className="py-3 px-4 text-center font-extrabold text-rose-600 dark:text-rose-400 tabular-nums whitespace-nowrap">
                      -{Math.abs(p.resource_gap)}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 min-w-[240px] leading-relaxed">
                      {p.allocation_recommendation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
