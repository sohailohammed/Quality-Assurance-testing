import React, { useMemo, useState } from "react";
import { AlertTriangle, Search, X, RotateCcw } from "lucide-react";
import { TestSession } from "../types";

interface AccessibilityAnalysisViewProps {
  session: TestSession;
}

export const AccessibilityAnalysisView: React.FC<AccessibilityAnalysisViewProps> = ({ session }) => {
  const a11y = session.accessibility;
  const [searchQuery, setSearchQuery] = useState("");
  const [impactFilter, setImpactFilter] = useState("All");

  const impacts = useMemo(() => {
    const set = new Set<string>(a11y.violations.map((v) => v.impact.toLowerCase()));
    return ["All", ...Array.from(set).sort()];
  }, [a11y.violations]);

  const filteredViolations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return a11y.violations.filter((v) => {
      if (impactFilter !== "All" && v.impact.toLowerCase() !== impactFilter) return false;
      if (q && !`${v.id} ${v.impact} ${v.description} ${v.node}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [a11y.violations, searchQuery, impactFilter]);

  const hasFilters = searchQuery.trim().length > 0 || impactFilter !== "All";

  const impactColor = (impact: string) => {
    const lower = impact.toLowerCase();
    if (lower === "critical") return "text-rose-600 dark:text-rose-400";
    if (lower === "serious") return "text-amber-700 dark:text-amber-400";
    if (lower === "moderate") return "text-accent-ink";
    return "text-ink-secondary";
  };

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="border-b border-line pb-5">
        <h2 className="text-2xl font-bold text-ink tracking-tight">Accessibility & WCAG Compliance</h2>
        <p className="text-sm text-ink-muted mt-1">
          Automated accessibility audit findings for <span className="text-accent-ink font-mono">{session.url}</span>
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 bg-surface border border-line rounded-xl divide-y md:divide-y-0 md:divide-x divide-line">
        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted uppercase tracking-wider">Compliance Standard</div>
          <div className="text-xl font-bold text-ink mt-2">{a11y.wcagLevel}</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted uppercase tracking-wider">Passed Checks</div>
          <div className="text-3xl font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums mt-2">{a11y.passedChecks}</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted uppercase tracking-wider">Violations Detected</div>
          <div className="text-3xl font-bold text-amber-700 dark:text-amber-400 font-mono tabular-nums mt-2">{a11y.violationsCount}</div>
        </div>
      </div>

      {/* Violations Panel */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">Accessibility Violations & Findings</h3>
            <p className="text-xs text-ink-muted mt-0.5">Filter by impact level or search affected DOM nodes.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rule ID, issue, or node..."
                aria-label="Search accessibility violations"
                className="h-9 pl-8 pr-8 w-60 bg-canvas border border-line rounded-lg text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear accessibility search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-secondary cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={impactFilter}
              onChange={(e) => setImpactFilter(e.target.value)}
              aria-label="Filter by impact level"
              className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer capitalize"
            >
              {impacts.map((imp) => (
                <option key={imp} value={imp} className="capitalize">
                  {imp === "All" ? "All Impacts" : imp}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setImpactFilter("All");
                }}
                className="h-9 px-3 bg-surface-subtle hover:bg-line text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="divide-y divide-line">
          {a11y.violations.length === 0 ? (
            <div className="py-12 text-center text-emerald-700 dark:text-emerald-400 text-sm font-medium">
              Zero accessibility violations detected for this session.
            </div>
          ) : filteredViolations.length === 0 ? (
            <div className="py-12 text-center text-ink-muted text-sm">
              No violations match your current search or impact filter.
            </div>
          ) : (
            filteredViolations.map((violation, idx) => (
              <div key={`${violation.id}-${idx}`} className="p-5 flex items-start gap-4 hover:bg-surface-subtle">
                <div className="w-9 h-9 rounded-lg bg-canvas border border-line text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono text-accent-ink">{violation.id}</span>
                    <span className={`text-xs font-semibold uppercase tracking-wide ${impactColor(violation.impact)}`}>
                      {violation.impact} impact
                    </span>
                  </div>
                  <h4 className="text-sm font-medium text-ink">{violation.description}</h4>
                  <p className="text-xs font-mono text-ink-muted bg-canvas px-3 py-2 rounded-lg border border-line break-all">
                    Target Node: {violation.node}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
