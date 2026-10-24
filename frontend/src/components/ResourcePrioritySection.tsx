import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ShieldAlert, Loader2, AlertCircle } from "lucide-react";
import type { ResourcePriorityRecord } from "@/types/api";

interface ResourcePrioritySectionProps {
  priorities: ResourcePriorityRecord[];
  loading: boolean;
  error: string | null;
}

export const ResourcePrioritySection: React.FC<ResourcePrioritySectionProps> = ({
  priorities,
  loading,
  error
}) => {
  const getPriorityBadge = (level: string) => {
    switch (level.toUpperCase()) {
      case "CRITICAL":
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">CRITICAL</span>;
      case "HIGH":
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">HIGH</span>;
      case "MEDIUM":
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">MEDIUM</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300">LOW</span>;
    }
  };

  return (
    <Card className="w-full bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700/80 rounded-2xl overflow-hidden mt-6">
      <CardHeader className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 py-4 px-6">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 rounded-xl">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
              Resource Priority & Actionable Allocations
            </CardTitle>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Department resource shortage rankings and recommended allocation actions
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Loader2 className="h-8 w-8 animate-spin mb-2 text-rose-600" />
            <p className="text-sm">Loading resource priority rankings...</p>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900">
            <p className="text-sm font-semibold">Unable to load priority data.</p>
            <p className="text-xs mt-1 text-rose-500">{error}</p>
          </div>
        ) : priorities.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-sm">
            No active critical resource priority shortages recorded.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-gray-600 dark:text-gray-300">
              <thead className="text-xs text-gray-500 uppercase bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="py-3 px-4 font-semibold">Priority</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold">Resource</th>
                  <th className="py-3 px-4 font-semibold text-center">Shortage</th>
                  <th className="py-3 px-4 font-semibold">Recommended Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                {priorities.slice(0, 15).map((p, idx) => (
                  <tr key={idx} className="hover:bg-gray-50/80 dark:hover:bg-gray-700/40 transition-colors">
                    <td className="py-3 px-4 font-medium">{getPriorityBadge(p.priority_level)}</td>
                    <td className="py-3 px-4">{p.date}</td>
                    <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">{p.department}</td>
                    <td className="py-3 px-4 capitalize">{p.resource_name?.replace("_", " ")}</td>
                    <td className="py-3 px-4 text-center font-bold text-rose-600 dark:text-rose-400">
                      -{Math.abs(p.resource_gap)}
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-300 max-w-xs truncate">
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
