import { useState, useEffect, useCallback } from "react";
import { Bed, ShieldAlert, Info } from "lucide-react";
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
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-teal-100/80 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
            <Bed className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Staffing, Beds &amp; Room Allocation
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Balance doctors, nurses, specialists, beds, and OPD rooms across outpatient departments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Department
          </label>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="input-control"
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
