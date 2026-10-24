import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Layers, Users, TrendingUp, AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
import { DepartmentComparisonSection } from "@/components/DepartmentComparisonSection";
import { mlApi } from "@/api/mlApi";

interface DeptStats {
  name: string;
  avgDaily: number;
  maxDaily: number;
  minDaily: number;
  totalVolume: number;
  resourceStatus: string;
  anomalyRate: string;
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const deptMetrics: DeptStats[] = [
    { name: "General Medicine", avgDaily: 345, maxDaily: 757, minDaily: 110, totalVolume: 539925, resourceStatus: "SHORTAGE", anomalyRate: "12.4%" },
    { name: "Pediatrics", avgDaily: 185, maxDaily: 480, minDaily: 45, totalVolume: 289525, resourceStatus: "ADEQUATE", anomalyRate: "6.8%" },
    { name: "Orthopedics", avgDaily: 152, maxDaily: 395, minDaily: 35, totalVolume: 237880, resourceStatus: "SHORTAGE", anomalyRate: "8.2%" },
    { name: "Ent", avgDaily: 128, maxDaily: 320, minDaily: 25, totalVolume: 200320, resourceStatus: "ADEQUATE", anomalyRate: "5.1%" },
    { name: "Dermatology", avgDaily: 115, maxDaily: 290, minDaily: 20, totalVolume: 179975, resourceStatus: "ADEQUATE", anomalyRate: "4.3%" },
    { name: "Cardiology", avgDaily: 96, maxDaily: 245, minDaily: 18, totalVolume: 150240, resourceStatus: "CRITICAL", anomalyRate: "14.2%" },
    { name: "Neurology", avgDaily: 88, maxDaily: 220, minDaily: 15, totalVolume: 137720, resourceStatus: "CRITICAL", anomalyRate: "15.1%" }
  ];

  useEffect(() => {
    const loadDepts = async () => {
      try {
        const res = await mlApi.getDepartments();
        if (res && res.departments) {
          setDepartments(res.departments);
        }
      } catch (err) {
        console.error("Failed to load departments:", err);
      } finally {
        setLoading(false);
      }
    };
    loadDepts();
  }, []);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Layers className="h-6 w-6 text-purple-600" />
          Department-Wise Outpatient Analytics
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
          Comparative throughput, peak demand, anomaly rates, and capacity statuses across all 7 hospital departments
        </p>
      </div>

      {/* Department Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {deptMetrics.map((dept, idx) => (
          <div key={idx} className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-xs hover:shadow-md transition-all space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-gray-900 dark:text-white">{dept.name}</h3>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                dept.resourceStatus === "CRITICAL" ? "bg-rose-100 text-rose-800" :
                dept.resourceStatus === "SHORTAGE" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
              }`}>
                {dept.resourceStatus}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <span className="text-gray-500 block">Avg Daily Intake</span>
                <span className="font-extrabold text-base text-gray-900 dark:text-white">{dept.avgDaily}</span>
              </div>
              <div className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <span className="text-gray-500 block">Peak Demand</span>
                <span className="font-extrabold text-base text-indigo-600 dark:text-indigo-400">{dept.maxDaily}</span>
              </div>
              <div className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <span className="text-gray-500 block">Min Daily</span>
                <span className="font-semibold text-gray-700 dark:text-gray-300">{dept.minDaily}</span>
              </div>
              <div className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <span className="text-gray-500 block">Anomaly Rate</span>
                <span className="font-semibold text-amber-600">{dept.anomalyRate}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Department Demand Comparison Bar Chart */}
      <DepartmentComparisonSection departments={departments} />
    </div>
  );
}
