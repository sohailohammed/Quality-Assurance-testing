import React, { useMemo, useState } from "react";
import { Search, X, RotateCcw } from "lucide-react";
import { TestSession } from "../types";

interface TraceabilityViewProps {
  session: TestSession;
}

type CoverageFilter = "All" | "Covered" | "Partial" | "Uncovered";

export const TraceabilityView: React.FC<TraceabilityViewProps> = ({ session }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [coverageFilter, setCoverageFilter] = useState<CoverageFilter>("All");

  const traceability = session.requirementsTraceability;

  const stats = useMemo(() => {
    const covered = traceability.filter((t) => t.coverageStatus === "Covered").length;
    const partial = traceability.filter((t) => t.coverageStatus === "Partial").length;
    const uncovered = traceability.filter((t) => t.coverageStatus === "Uncovered").length;
    const rate = traceability.length > 0 ? Math.round((covered / traceability.length) * 100) : 0;
    return { total: traceability.length, covered, partial, uncovered, rate };
  }, [traceability]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return traceability.filter((item) => {
      if (coverageFilter !== "All" && item.coverageStatus !== coverageFilter) return false;
      if (
        q &&
        !`${item.requirementId} ${item.description} ${item.sourceFile} ${item.assignedModule} ${item.relatedTestCases.join(" ")}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [traceability, searchQuery, coverageFilter]);

  const hasActiveFilters = searchQuery.trim().length > 0 || coverageFilter !== "All";

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="border-b border-line pb-5">
        <h2 className="text-2xl font-bold text-ink tracking-tight">Requirements Traceability Matrix</h2>
        <p className="text-sm text-ink-muted mt-1">
          End-to-end mapping between project requirements and executed test cases for{" "}
          <span className="text-accent-ink font-medium">{session.assignment.projectName}</span>.
        </p>
      </div>

      {/* Hairline KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-surface border border-line rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-line">
        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted uppercase tracking-wider">Total Requirements</div>
          <div className="text-3xl font-bold font-mono text-ink tabular-nums mt-2">{stats.total}</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted uppercase tracking-wider">Covered</div>
          <div className="text-3xl font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums mt-2">{stats.covered}</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted uppercase tracking-wider">Partial / Uncovered</div>
          <div className="text-3xl font-bold font-mono text-amber-700 dark:text-amber-400 tabular-nums mt-2">
            {stats.partial + stats.uncovered}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted uppercase tracking-wider">Coverage Rate</div>
          <div className="text-3xl font-bold font-mono text-accent-ink tabular-nums mt-2">{stats.rate}%</div>
        </div>
      </div>

      {/* Table + Filters */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search requirement ID, description, module, source, or test ID..."
              aria-label="Search requirements traceability"
              className="w-full h-9 pl-9 pr-8 bg-canvas border border-line rounded-lg text-[13px] text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear requirement search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-secondary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={coverageFilter}
              onChange={(e) => setCoverageFilter(e.target.value as CoverageFilter)}
              aria-label="Filter by coverage status"
              className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Covered">Covered</option>
              <option value="Partial">Partial</option>
              <option value="Uncovered">Uncovered</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCoverageFilter("All");
                }}
                className="h-9 px-3 bg-surface-subtle hover:bg-line text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}

            <span className="text-xs font-mono text-ink-muted tabular-nums pl-1">
              {filtered.length} of {traceability.length}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-raised border-b border-line text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Req ID</th>
                <th className="py-3 px-4">Requirement Description</th>
                <th className="py-3 px-4 whitespace-nowrap">Source File</th>
                <th className="py-3 px-4 whitespace-nowrap">Module</th>
                <th className="py-3 px-4">Mapped Test Cases</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-ink-muted">
                    No requirements match your current search or coverage filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => (
                  <tr key={`${item.requirementId}-${idx}`} className="hover:bg-surface-subtle transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-accent-ink whitespace-nowrap">
                      {item.requirementId}
                    </td>
                    <td className="py-3.5 px-4 text-ink-secondary min-w-[240px]">{item.description}</td>
                    <td className="py-3.5 px-4 font-mono text-ink-muted whitespace-nowrap">{item.sourceFile}</td>
                    <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap">{item.assignedModule}</td>
                    <td className="py-3.5 px-4 font-mono text-ink-secondary">
                      {item.relatedTestCases.length > 0 ? item.relatedTestCases.join(", ") : "—"}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          item.coverageStatus === "Covered"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : item.coverageStatus === "Partial"
                            ? "text-amber-700 dark:text-amber-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {item.coverageStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
