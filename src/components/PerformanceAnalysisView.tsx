import React from "react";
import { Zap } from "lucide-react";
import { TestSession } from "../types";

interface PerformanceAnalysisViewProps {
  session: TestSession;
}

function getRating(value: number, goodMax: number, poorMin: number): { label: string; color: string } {
  if (value <= goodMax) return { label: "Good", color: "text-emerald-700 dark:text-emerald-400" };
  if (value >= poorMin) return { label: "Poor", color: "text-rose-600 dark:text-rose-400" };
  return { label: "Needs Work", color: "text-amber-700 dark:text-amber-400" };
}

export const PerformanceAnalysisView: React.FC<PerformanceAnalysisViewProps> = ({ session }) => {
  const perf = session.performance;
  const scoreColor =
    perf.score >= 90 ? "text-emerald-700 dark:text-emerald-400" : perf.score >= 50 ? "text-amber-700 dark:text-amber-400" : "text-rose-600 dark:text-rose-400";

  const metrics = [
    {
      label: "First Contentful Paint (FCP)",
      value: perf.fcp,
      unit: "ms",
      target: "Target < 1800ms",
      rating: getRating(perf.fcp, 1800, 3000),
    },
    {
      label: "Largest Contentful Paint (LCP)",
      value: perf.lcp,
      unit: "ms",
      target: "Target < 2500ms",
      rating: getRating(perf.lcp, 2500, 4000),
    },
    {
      label: "Total Blocking Time (TBT)",
      value: perf.tbt,
      unit: "ms",
      target: "Target < 200ms",
      rating: getRating(perf.tbt, 200, 600),
    },
    {
      label: "Cumulative Layout Shift (CLS)",
      value: perf.cls,
      unit: "",
      target: "Target < 0.1",
      rating: getRating(perf.cls, 0.1, 0.25),
    },
    {
      label: "Speed Index",
      value: perf.speedIndex,
      unit: "ms",
      target: "Target < 3400ms",
      rating: getRating(perf.speedIndex, 3400, 5800),
    },
  ];

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="border-b border-line pb-5">
        <h2 className="text-2xl font-bold text-ink tracking-tight">Performance & Web Vitals</h2>
        <p className="text-sm text-ink-muted mt-1">
          Core Web Vitals evaluation for <span className="text-accent-ink font-mono">{session.url}</span>
        </p>
      </div>

      {/* Overall Score */}
      <div className="bg-surface border border-line p-6 sm:p-8 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-accent-ink text-xs font-semibold uppercase tracking-wider">
            <Zap className="w-4 h-4" />
            <span>Performance Score</span>
          </div>
          <h3 className="text-2xl font-bold text-ink tracking-tight">
            {perf.score >= 90 ? "Strong Loading Performance" : perf.score >= 50 ? "Moderate Performance — Optimization Advised" : "Performance Bottlenecks Detected"}
          </h3>
          <p className="text-sm text-ink-muted max-w-xl">
            Measured across desktop viewport profile ({session.viewport}) using standardized Web Vitals thresholds.
          </p>
        </div>

        <div className="bg-canvas border border-line px-8 py-5 rounded-xl text-center shrink-0">
          <span className={`block text-4xl font-bold font-mono tabular-nums ${scoreColor}`}>{perf.score}</span>
          <span className="text-xs text-ink-muted">out of 100</span>
        </div>
      </div>

      {/* Metrics Hairline Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 bg-surface border border-line rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-line">
        {metrics.map((m) => (
          <div key={m.label} className="p-5 space-y-2">
            <div className="text-[11px] font-medium text-ink-muted uppercase tracking-wider">{m.label}</div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-ink font-mono tabular-nums">{m.value}</span>
              {m.unit && <span className="text-xs text-ink-muted">{m.unit}</span>}
            </div>
            <div className="flex items-center justify-between text-xs pt-1">
              <span className={`font-semibold ${m.rating.color}`}>{m.rating.label}</span>
              <span className="text-ink-muted">{m.target}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
