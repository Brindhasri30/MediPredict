import { Award } from "lucide-react";
import { ModelPerformanceSection } from "@/components/ModelPerformanceSection";
import { ExplainabilitySection } from "@/components/ExplainabilitySection";

export default function ModelPerformancePage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Award className="h-6 w-6 text-indigo-600" />
          Model Evaluation, Performance & Explainability
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
          Empirically verified evaluation metrics, historical backtest benchmarks, and feature explainability drivers
        </p>
      </div>

      {/* Model Performance & Comparison Component */}
      <ModelPerformanceSection />

      {/* Prediction Explainability Component */}
      <ExplainabilitySection />
    </div>
  );
}
