import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { Bed, ShieldAlert, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import type { ResourceRecord } from "@/types/api";

interface ResourceSectionProps {
  resources: ResourceRecord[];
  loading: boolean;
  error: string | null;
  selectedDept: string;
}

export const ResourceSection: React.FC<ResourceSectionProps> = ({
  resources,
  loading,
  error,
  selectedDept
}) => {
  // Aggregate / latest resource row
  const latestRec = resources.length > 0 ? resources[0] : null;

  const comparisonData = latestRec ? [
    { name: "Doctors", Available: latestRec.doctors_available, Required: latestRec.required_doctors, status: latestRec.doctor_status },
    { name: "Nurses", Available: latestRec.nurses_available, Required: latestRec.required_nurses, status: latestRec.nurse_status },
    { name: "Specialists", Available: latestRec.specialists_available, Required: latestRec.required_specialists, status: latestRec.specialist_status },
    { name: "Beds", Available: latestRec.beds_available, Required: latestRec.required_beds, status: latestRec.bed_status },
    { name: "OPD Rooms", Available: latestRec.opd_rooms_available, Required: latestRec.required_opd_rooms, status: latestRec.opd_room_status },
  ] : [];

  const getStatusBadge = (status?: string) => {
    if (!status) return null;
    const isShortage = status.toUpperCase().includes("SHORTAGE") || status.toUpperCase().includes("CRITICAL");
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
        isShortage ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
      }`}>
        {status}
      </span>
    );
  };

  return (
    <Card className="w-full bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700/80 rounded-2xl overflow-hidden mt-6">
      <CardHeader className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 py-4 px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-teal-100 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400 rounded-xl">
              <Bed className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                Hospital Resource Optimization
              </CardTitle>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Available vs Required resources for {selectedDept}
              </p>
            </div>
          </div>

          {latestRec && getStatusBadge(latestRec.overall_resource_status)}
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Loader2 className="h-8 w-8 animate-spin mb-2 text-teal-600" />
            <p className="text-sm">Loading resource optimization data...</p>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900">
            <p className="text-sm font-semibold">Unable to load resource data.</p>
            <p className="text-xs mt-1 text-rose-500">{error}</p>
          </div>
        ) : !latestRec ? (
          <div className="py-16 text-center text-gray-400 text-sm">
            No resource optimization records found for the selected department.
          </div>
        ) : (
          <div className="space-y-6">
            {/* Chart: Available vs Required */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6b7280" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1f2937",
                      borderColor: "#374151",
                      borderRadius: "0.75rem",
                      color: "#fff",
                      fontSize: "12px"
                    }}
                  />
                  <Legend wrapperStyle={{ paddingTop: "10px", fontSize: "12px" }} />
                  <Bar dataKey="Available" fill="#0d9488" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Required" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Recommendation Box */}
            {latestRec.resource_recommendation && (
              <div className="p-4 bg-teal-50/60 dark:bg-gray-900/60 rounded-xl border border-teal-100 dark:border-gray-700 text-xs text-teal-900 dark:text-teal-300">
                <span className="font-bold uppercase text-teal-800 dark:text-teal-400 block mb-1">
                  Resource Recommendation
                </span>
                <p>{latestRec.resource_recommendation}</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
