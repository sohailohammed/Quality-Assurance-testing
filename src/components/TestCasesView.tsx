import React, { useEffect, useMemo, useState } from "react";
import { Search, X, Download, Filter, CheckSquare } from "lucide-react";
import Papa from "papaparse";
import { ActiveTab, TestSession } from "../types";

interface TestCasesViewProps {
  session: TestSession;
  initialModuleFilter?: string;
  setActiveTab: (tab: ActiveTab) => void;
}

export const TestCasesView: React.FC<TestCasesViewProps> = ({
  session,
  initialModuleFilter = "All",
  setActiveTab,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [moduleFilter, setModuleFilter] = useState(initialModuleFilter);
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [severityFilter, setSeverityFilter] = useState("All");

  useEffect(() => {
    setModuleFilter(initialModuleFilter || "All");
  }, [initialModuleFilter, session.id]);

  const moduleOptions = useMemo(() => {
    const set = new Set<string>();
    session.testCases.forEach((tc) => set.add(tc["Module Name"]));
    return Array.from(set).sort();
  }, [session.testCases]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return session.testCases.filter((tc) => {
      const matchesSearch =
        !q ||
        tc["Module ID"].toLowerCase().includes(q) ||
        tc["Module Name"].toLowerCase().includes(q) ||
        tc["Test Case Title"].toLowerCase().includes(q) ||
        tc["Test Type"].toLowerCase().includes(q) ||
        tc["Assigned Tester"].toLowerCase().includes(q) ||
        tc["Requirement ID"].toLowerCase().includes(q) ||
        tc["Actual Result"].toLowerCase().includes(q) ||
        tc["Defect ID"].toLowerCase().includes(q) ||
        tc.Comments.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || tc.Status === statusFilter;
      const matchesModule = moduleFilter === "All" || tc["Module Name"] === moduleFilter;
      const matchesPriority = priorityFilter === "All" || tc.Priority === priorityFilter;
      const matchesSeverity = severityFilter === "All" || tc.Severity === severityFilter;
      return matchesSearch && matchesStatus && matchesModule && matchesPriority && matchesSeverity;
    });
  }, [session.testCases, searchQuery, statusFilter, moduleFilter, priorityFilter, severityFilter]);

  const hasFilters = Boolean(
    searchQuery ||
      statusFilter !== "All" ||
      moduleFilter !== "All" ||
      priorityFilter !== "All" ||
      severityFilter !== "All"
  );

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("All");
    setModuleFilter("All");
    setPriorityFilter("All");
    setSeverityFilter("All");
  };

  const handleDownloadCSV = () => {
    const csv = Papa.unparse(filteredCases);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `TestPilot_AI_18Column_${session.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">
            Standardized 18-Column Test Cases
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            {session.assignment.projectName} · {session.industry} ·{" "}
            <span className="font-mono tabular-nums text-ink-secondary">
              {filteredCases.length} of {session.testCases.length} shown
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("manual-execution")}
            className="px-3.5 py-2 bg-surface-subtle hover:bg-surface-subtle text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Execute Manually
          </button>
          <button
            type="button"
            onClick={handleDownloadCSV}
            disabled={filteredCases.length === 0}
            className="px-3.5 py-2 bg-surface-subtle hover:bg-surface-subtle disabled:opacity-50 text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <a
            href={`/api/tests/${session.id}/export-excel`}
            className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Excel (.xlsx)
          </a>
        </div>
      </div>

      {/* Search & Multi-Facet Filters */}
      <div className="bg-surface border border-line p-3.5 rounded-xl flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID, module, title, requirement, defect, tester, or comment..."
            aria-label="Search test cases"
            className="w-full h-9 pl-9 pr-8 bg-canvas border border-line rounded-lg text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-secondary cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-ink-muted hidden sm:block" />
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            aria-label="Filter by module"
            className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer"
          >
            <option value="All">All Modules</option>
            {moduleOptions.map((mod) => (
              <option key={mod} value={mod}>
                {mod}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="PASS">PASS</option>
            <option value="FAIL">FAIL</option>
            <option value="BLOCKED">BLOCKED</option>
            <option value="IN PROGRESS">IN PROGRESS</option>
            <option value="NOT EXECUTED">NOT EXECUTED</option>
            <option value="NEEDS MANUAL VERIFICATION">NEEDS MANUAL VERIFICATION</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer"
          >
            <option value="All">All Priorities</option>
            <option value="P1">P1</option>
            <option value="P2">P2</option>
            <option value="P3">P3</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            aria-label="Filter by severity"
            className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer"
          >
            <option value="All">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 px-3 text-xs font-medium text-ink-secondary bg-surface-subtle hover:bg-line rounded-lg cursor-pointer whitespace-nowrap"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Exact 18-Column Table */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[62vh]">
          <table className="w-full text-left text-xs text-ink-secondary whitespace-nowrap">
            <thead className="sticky top-0 z-10 bg-surface-raised text-ink-secondary font-semibold border-b border-line">
              <tr>
                <th className="px-3.5 py-3">Module ID</th>
                <th className="px-3.5 py-3">Module Name</th>
                <th className="px-3.5 py-3">Test Case Title</th>
                <th className="px-3.5 py-3">Test Type</th>
                <th className="px-3.5 py-3">Priority</th>
                <th className="px-3.5 py-3">Severity</th>
                <th className="px-3.5 py-3">Assigned Tester</th>
                <th className="px-3.5 py-3">Requirement ID</th>
                <th className="px-3.5 py-3">Status</th>
                <th className="px-3.5 py-3">Cycle</th>
                <th className="px-3.5 py-3">Execution Date</th>
                <th className="px-3.5 py-3">Executed By</th>
                <th className="px-3.5 py-3">Actual Result</th>
                <th className="px-3.5 py-3">Defect ID</th>
                <th className="px-3.5 py-3">Retest Date</th>
                <th className="px-3.5 py-3">Retest Result</th>
                <th className="px-3.5 py-3">BA Clarification</th>
                <th className="px-3.5 py-3">Comments</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredCases.length === 0 ? (
                <tr>
                  <td colSpan={18} className="p-12 text-center">
                    <div className="space-y-3">
                      <p className="text-sm text-ink-muted">
                        No test cases match your search or filter criteria.
                      </p>
                      {hasFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="px-4 py-2 bg-surface-subtle hover:bg-line text-ink-secondary text-xs font-medium rounded-lg cursor-pointer"
                        >
                          Reset Filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCases.map((tc, idx) => {
                  const statusClass =
                    tc.Status === "PASS"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : tc.Status === "FAIL"
                      ? "text-rose-600 dark:text-rose-400"
                      : tc.Status === "BLOCKED"
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-ink-secondary";
                  return (
                    <tr key={`${tc["Module ID"]}-${tc["Test Case Title"]}-${idx}`} className="hover:bg-surface-subtle">
                      <td className="px-3.5 py-3 font-mono font-semibold text-accent-ink tabular-nums">
                        {tc["Module ID"]}
                      </td>
                      <td className="px-3.5 py-3 text-ink-secondary">{tc["Module Name"]}</td>
                      <td className="px-3.5 py-3 font-medium text-ink max-w-xs truncate">
                        {tc["Test Case Title"]}
                      </td>
                      <td className="px-3.5 py-3 text-ink-muted">{tc["Test Type"]}</td>
                      <td className="px-3.5 py-3 font-mono font-semibold text-ink-secondary tabular-nums">
                        {tc.Priority}
                      </td>
                      <td className="px-3.5 py-3 text-ink-secondary">{tc.Severity}</td>
                      <td className="px-3.5 py-3 text-ink-secondary">{tc["Assigned Tester"]}</td>
                      <td className="px-3.5 py-3 font-mono text-accent-ink tabular-nums">
                        {tc["Requirement ID"]}
                      </td>
                      <td className={`px-3.5 py-3 font-mono font-semibold ${statusClass}`}>
                        {tc.Status}
                      </td>
                      <td className="px-3.5 py-3 text-ink-muted">{tc.Cycle}</td>
                      <td className="px-3.5 py-3 font-mono text-ink-muted tabular-nums">
                        {tc["Execution Date"]}
                      </td>
                      <td className="px-3.5 py-3 text-ink-secondary">{tc["Executed By"]}</td>
                      <td className="px-3.5 py-3 text-ink-secondary max-w-xs truncate">
                        {tc["Actual Result"]}
                      </td>
                      <td className={`px-3.5 py-3 font-mono tabular-nums ${tc["Defect ID"] && tc["Defect ID"] !== "None" ? "text-rose-600 dark:text-rose-400 font-semibold" : "text-ink-muted"}`}>
                        {tc["Defect ID"]}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-ink-muted tabular-nums">
                        {tc["Retest Date"]}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-ink-secondary">{tc["Retest Result"]}</td>
                      <td className="px-3.5 py-3 font-mono text-ink-secondary">{tc["BA Clarification"]}</td>
                      <td className="px-3.5 py-3 text-ink-muted max-w-xs truncate">{tc.Comments}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
