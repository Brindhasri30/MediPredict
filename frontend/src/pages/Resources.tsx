import { useState, useEffect, useCallback } from "react";
import { Bed, ShieldAlert, Loader2, Info } from "lucide-react";
import { mlApi } from "@/api/mlApi";
import type { ResourceRecord, ResourcePriorityRecord } from "@/types/api";
import { ResourceSection } from "@/components/ResourceSection";
import { ResourcePrioritySection } from "@/components/ResourcePrioritySection";

export default function ResourcesPage() {
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>("All Departments");

  const [resources, setResources] = useState<ResourceRecord[]>([]);
  const [priorities, setPriorities] = useState<ResourcePriorityRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadDepts = async () => {
      try {
        const res = await mlApi.getDepartments();
        if (res && res.departments) {
          setDepartments(res.departments);
        }
      } catch (err) {
        console.error("Failed to load departments:", err);
      }
    };
    loadDepts();
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const deptParam = selectedDept === "All Departments" ? undefined : selectedDept;
      const [resData, prioData] = await Promise.all([
        mlApi.getResources({ department: deptParam }),
        mlApi.getResourcePriority({ department: deptParam })
      ]);
      setResources(resData);
      setPriorities(prioData);
    } catch (err: any) {
      setError(err.message || "Unable to load resource optimization data.");
    } finally {
      setLoading(false);
    }
  }, [selectedDept]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const criticalPriorities = priorities.filter(p => p.priority_level === "CRITICAL");
  const highPriorities = priorities.filter(p => p.priority_level === "HIGH");

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Bed className="h-6 w-6 text-teal-600" />
            Hospital Resource Optimization & Priority Allocation
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Optimizing doctors, nurses, specialists, beds, and OPD rooms capacity across departments
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <label className="text-xs font-semibold text-gray-500 uppercase">Department:</label>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="text-xs sm:text-sm border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="All Departments">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Critical & High Priority Callouts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200">
          <div className="flex items-center space-x-2 font-bold text-sm mb-1">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            <span>Critical Priority Shortages ({criticalPriorities.length})</span>
          </div>
          <p className="text-xs text-rose-700 dark:text-rose-300">
            Immediate resource reallocation required for severe capacity bottlenecks.
          </p>
        </div>

        <div className="p-4 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200">
          <div className="flex items-center space-x-2 font-bold text-sm mb-1">
            <Info className="h-4 w-4 text-amber-600" />
            <span>High Priority Shortages ({highPriorities.length})</span>
          </div>
          <p className="text-xs text-amber-700 dark:text-amber-300">
            Monitor closely for upcoming shifts to prevent patient queue delays.
          </p>
        </div>
      </div>

      {/* Resource Optimization Comparison Chart & Recommendation */}
      <ResourceSection
        resources={resources}
        loading={loading}
        error={error}
        selectedDept={selectedDept}
      />

      {/* Priority Allocation Rankings Table */}
      <ResourcePrioritySection
        priorities={priorities}
        loading={loading}
        error={error}
      />
    </div>
  );
}
