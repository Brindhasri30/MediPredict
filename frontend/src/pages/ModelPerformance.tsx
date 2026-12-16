import { Award } from "lucide-react";
import { ModelPerformanceSection } from "@/components/ModelPerformanceSection";
import { ExplainabilitySection } from "@/components/ExplainabilitySection";

export default function ModelPerformancePage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="surface-card p-6 flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-indigo-100/80 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
          <Award className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Model Evaluation, Performance &amp; Explainability
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Empirically verified evaluation metrics, historical backtest benchmarks &amp; SHAP feature attributions
          </p>
        </div>
      </div>

      {/* Model Performance & Comparison Component */}
      <ModelPerformanceSection />

      {/* Prediction Explainability Component */}
      <ExplainabilitySection />
    </div>
  );
}
