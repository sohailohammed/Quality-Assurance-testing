import React, { useMemo, useState } from "react";
import { ArrowRight, Search, X, Download, Filter, Plus } from "lucide-react";
import { TestSession, ActiveTab } from "../types";

interface MyAssignmentsViewProps {
  sessions: TestSession[];
  setActiveTab: (tab: ActiveTab) => void;
  onSelectSession: (session: TestSession) => void;
}

export const MyAssignmentsView: React.FC<MyAssignmentsViewProps> = ({
  sessions,
  setActiveTab,
  onSelectSession,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [industryFilter, setIndustryFilter] = useState("All");

  const industries = useMemo(() => {
    const set = new Set<string>();
    sessions.forEach((s) => set.add(s.industry));
    return Array.from(set).sort();
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      const a = s.assignment;
      const matchesSearch =
        !q ||
        a.projectName.toLowerCase().includes(q) ||
        a.testerName.toLowerCase().includes(q) ||
        s.url.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        a.assignedModules.some((m) => m.toLowerCase().includes(q)) ||
        a.assignedTasks.some((t) => t.toLowerCase().includes(q));
      const matchesPriority = priorityFilter === "All" || a.priority === priorityFilter;
      const matchesIndustry = industryFilter === "All" || s.industry === industryFilter;
      return matchesSearch && matchesPriority && matchesIndustry;
    });
  }, [sessions, searchQuery, priorityFilter, industryFilter]);

  const hasFilters = Boolean(searchQuery || priorityFilter !== "All" || industryFilter !== "All");

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">My Testing Assignments</h1>
          <p className="text-sm text-ink-muted mt-1">
            Review assigned modules, deadlines, and live execution progress across projects.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab("new-test")}
          className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Assignment
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 bg-surface border border-line p-3.5 rounded-xl">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by project, tester, module, task, or URL..."
            aria-label="Search assignments"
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

        <div className="flex flex-wrap items-center gap-2.5">
          <Filter className="w-4 h-4 text-ink-muted hidden sm:block" />
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer"
          >
            <option value="All">All Priorities</option>
            <option value="P1">P1 – High</option>
            <option value="P2">P2 – Medium</option>
            <option value="P3">P3 – Low</option>
          </select>

          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            aria-label="Filter by industry"
            className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer"
          >
            <option value="All">All Industries</option>
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setPriorityFilter("All");
                setIndustryFilter("All");
              }}
              className="h-9 px-3 text-xs font-medium text-ink-secondary bg-surface-subtle hover:bg-line rounded-lg cursor-pointer whitespace-nowrap"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Assignment Cards */}
      {filteredSessions.length === 0 ? (
        <div className="bg-surface border border-line rounded-xl p-12 text-center space-y-3">
          <p className="text-sm text-ink-muted">No assignments match your current search or filters.</p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setPriorityFilter("All");
                setIndustryFilter("All");
              }}
              className="px-4 py-2 bg-surface-subtle hover:bg-line text-ink-secondary text-xs font-medium rounded-lg cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSessions.map((session) => {
            const a = session.assignment;
            return (
              <div
                key={session.id}
                className="bg-surface border border-line rounded-xl p-6 space-y-5 hover:border-line-strong"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-line">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                      <span className="font-mono text-accent-ink">{session.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{a.testingType}</span>
                      <span aria-hidden="true">·</span>
                      <span>Priority {a.priority}</span>
                      <span aria-hidden="true">·</span>
                      <span>{a.testingCycle}</span>
                    </div>
                    <h2 className="text-lg font-bold text-ink">{a.projectName}</h2>
                    <div className="text-xs font-mono text-ink-muted truncate">{session.url}</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={`/api/tests/${session.id}/export-excel`}
                      className="px-3.5 py-2 bg-surface-subtle hover:bg-surface-subtle text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Excel (.xlsx)
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSession(session);
                        setActiveTab("test-cases");
                      }}
                      className="px-3.5 py-2 bg-surface-subtle hover:bg-surface-subtle text-ink-secondary text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      Test Cases
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSession(session);
                        setActiveTab("manual-execution");
                      }}
                      className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      Open Assignment
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-ink-muted">Tester &amp; Due Date</div>
                    <div className="text-ink-secondary font-medium">{a.testerName}</div>
                    <div className="text-xs font-mono text-ink-muted tabular-nums">
                      Due {a.deadline} · {sOrNo(session.industry)}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs font-medium text-ink-muted">
                      Assigned Modules ({a.assignedModules.length})
                    </div>
                    <div className="text-xs text-ink-secondary leading-relaxed">
                      {a.assignedModules.join(" · ") || "No modules assigned"}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-ink-muted">Execution Pass Rate</span>
                      <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {session.stats.passed}/{session.stats.totalTestCases} passed ({session.stats.passRate}%)
                      </span>
                    </div>
                    <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-accent h-full rounded-full"
                        style={{ width: `${Math.min(100, Math.max(0, session.stats.passRate))}%` }}
                      />
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-ink-muted">
                      {session.stats.failed} failed · {session.stats.blocked} blocked · {session.stats.pending} pending
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

function sOrNo(value: string) {
  return value || "Unspecified";
}
