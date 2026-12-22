import React, { useMemo, useState } from "react";
import {
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  X,
  Plus,
  Download,
} from "lucide-react";
import { BugItem, TestSession } from "../types";

interface BugReportsViewProps {
  session: TestSession;
  onSessionUpdated: (updatedSession: TestSession) => void;
}

export const BugReportsView: React.FC<BugReportsViewProps> = ({
  session,
  onSessionUpdated,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [expandedBugId, setExpandedBugId] = useState<string | null>(
    session.bugs[0]?.id || null
  );
  const [showNewBugForm, setShowNewBugForm] = useState(false);

  // New bug fields
  const [newTitle, setNewTitle] = useState("");
  const [newModule, setNewModule] = useState(session.assignment.assignedModules[0] || "General");
  const [newRelatedTc, setNewRelatedTc] = useState("");
  const [newSeverity, setNewSeverity] = useState<BugItem["severity"]>("High");
  const [newPriority, setNewPriority] = useState<BugItem["priority"]>("P1");
  const [newDescription, setNewDescription] = useState("");
  const [newSteps, setNewSteps] = useState("");
  const [newExpected, setNewExpected] = useState("");
  const [newActual, setNewActual] = useState("");
  const [newFix, setNewFix] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const filteredBugs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return session.bugs.filter((bug) => {
      const matchesSearch =
        !q ||
        bug.id.toLowerCase().includes(q) ||
        bug.title.toLowerCase().includes(q) ||
        bug.description.toLowerCase().includes(q) ||
        bug.module.toLowerCase().includes(q) ||
        bug.relatedTestCaseId.toLowerCase().includes(q) ||
        bug.suggestedFix.toLowerCase().includes(q);
      const matchesSeverity = severityFilter === "All" || bug.severity === severityFilter;
      const matchesStatus = statusFilter === "All" || bug.status === statusFilter;
      return matchesSearch && matchesSeverity && matchesStatus;
    });
  }, [session.bugs, searchQuery, severityFilter, statusFilter]);

  const hasFilters = Boolean(searchQuery || severityFilter !== "All" || statusFilter !== "All");

  const handleStatusChange = async (bugId: string, status: BugItem["status"]) => {
    try {
      const res = await fetch(`/api/tests/${session.id}/bugs/${bugId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onSessionUpdated(data.session);
      }
    } catch (err) {
      console.error("Failed to update bug status:", err);
    }
  };

  const handleCreateBug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setFormError("Bug title is required.");
      return;
    }
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/tests/${session.id}/bugs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          module: newModule,
          relatedTestCaseId: newRelatedTc || "N/A",
          severity: newSeverity,
          priority: newPriority,
          description: newDescription,
          reproductionSteps: newSteps,
          expectedResult: newExpected,
          actualResult: newActual,
          suggestedFix: newFix,
        }),
      });
      const data = await res.json();
      setSubmitting(false);
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to log defect.");
      }
      onSessionUpdated(data.session);
      setExpandedBugId(data.bug.id);
      setShowNewBugForm(false);
      setNewTitle("");
      setNewRelatedTc("");
      setNewDescription("");
      setNewSteps("");
      setNewExpected("");
      setNewActual("");
      setNewFix("");
    } catch (err: unknown) {
      setSubmitting(false);
      setFormError(err instanceof Error ? err.message : "Failed to report bug.");
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Bug Reports &amp; Defects</h1>
          <p className="text-sm text-ink-muted mt-1">
            {session.assignment.projectName} ·{" "}
            <span className="font-mono tabular-nums text-ink-secondary">
              {filteredBugs.length} of {session.bugs.length} defects
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={`/api/tests/${session.id}/export-bugs-excel`}
            className="px-3.5 py-2 bg-surface-subtle hover:bg-surface-subtle text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Bugs (.xlsx)
          </a>
          <button
            type="button"
            onClick={() => setShowNewBugForm((prev) => !prev)}
            className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Report Defect
          </button>
        </div>
      </div>

      {/* Create Defect Drawer */}
      {showNewBugForm && (
        <form
          onSubmit={handleCreateBug}
          className="bg-surface border border-accent/40 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Log New Defect</h2>
            <button
              type="button"
              onClick={() => setShowNewBugForm(false)}
              aria-label="Close form"
              className="text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/30 px-3 py-2 rounded-lg">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">Bug Title *</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Discount code resets on page refresh"
                className="w-full h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Module</label>
                <input
                  type="text"
                  value={newModule}
                  onChange={(e) => setNewModule(e.target.value)}
                  className="w-full h-9 px-2.5 bg-canvas border border-line rounded-lg text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Severity</label>
                <select
                  value={newSeverity}
                  onChange={(e) => setNewSeverity(e.target.value as BugItem["severity"])}
                  className="w-full h-9 px-2 bg-canvas border border-line rounded-lg text-xs text-ink-secondary"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Priority</label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as BugItem["priority"])}
                  className="w-full h-9 px-2 bg-canvas border border-line rounded-lg text-xs text-ink-secondary"
                >
                  <option value="P1">P1</option>
                  <option value="P2">P2</option>
                  <option value="P3">P3</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">Description</label>
              <textarea
                rows={2}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="w-full p-2.5 bg-canvas border border-line rounded-lg text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">
                Steps to Reproduce (one per line)
              </label>
              <textarea
                rows={2}
                value={newSteps}
                onChange={(e) => setNewSteps(e.target.value)}
                placeholder={"Open page\nEnter invalid input\nSubmit form"}
                className="w-full p-2.5 bg-canvas border border-line rounded-lg text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">Expected Result</label>
              <input
                type="text"
                value={newExpected}
                onChange={(e) => setNewExpected(e.target.value)}
                className="w-full h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">Actual Result</label>
              <input
                type="text"
                value={newActual}
                onChange={(e) => setNewActual(e.target.value)}
                className="w-full h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">
                Related Test Case ID
              </label>
              <input
                type="text"
                value={newRelatedTc}
                onChange={(e) => setNewRelatedTc(e.target.value)}
                placeholder="e.g., TC-M01-001"
                className="w-full h-9 px-3 bg-canvas border border-line rounded-lg text-xs font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Suggested Fix</label>
            <input
              type="text"
              value={newFix}
              onChange={(e) => setNewFix(e.target.value)}
              className="w-full h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowNewBugForm(false)}
              className="px-4 py-2 bg-surface-subtle hover:bg-line text-ink-secondary text-xs font-medium rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              {submitting ? "Saving..." : "Save Defect"}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="bg-surface border border-line p-3.5 rounded-xl flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search bug ID, title, module, test case, or fix..."
            aria-label="Search bugs"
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
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            aria-label="Filter by severity"
            className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary cursor-pointer"
          >
            <option value="All">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="h-9 px-3 bg-canvas border border-line rounded-lg text-xs text-ink-secondary cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Resolved">Resolved</option>
            <option value="Suspected">Suspected</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSeverityFilter("All");
                setStatusFilter("All");
              }}
              className="h-9 px-3 text-xs font-medium text-ink-secondary bg-surface-subtle hover:bg-line rounded-lg cursor-pointer whitespace-nowrap"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Bug List */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden divide-y divide-line">
        {filteredBugs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm text-ink-muted">
              {hasFilters ? "No defects match your current filters." : "No defects reported in this project."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSeverityFilter("All");
                  setStatusFilter("All");
                }}
                className="px-4 py-2 bg-surface-subtle hover:bg-line text-ink-secondary text-xs font-medium rounded-lg cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          filteredBugs.map((bug) => {
            const isExpanded = expandedBugId === bug.id;
            const sevColor =
              bug.severity === "Critical"
                ? "text-rose-600 dark:text-rose-400"
                : bug.severity === "High"
                ? "text-amber-700 dark:text-amber-400"
                : "text-ink-secondary";
            return (
              <div key={bug.id}>
                <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-subtle">
                  <button
                    type="button"
                    onClick={() => setExpandedBugId(isExpanded ? null : bug.id)}
                    className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                      <span className="font-mono text-rose-600 dark:text-rose-400">{bug.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{bug.module}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${sevColor}`}>{bug.severity}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{bug.priority}</span>
                    </div>
                    <div className="text-sm font-semibold text-ink">{bug.title}</div>
                  </button>

                  <div className="flex items-center gap-3 shrink-0">
                    <select
                      value={bug.status}
                      onChange={(e) =>
                        handleStatusChange(bug.id, e.target.value as BugItem["status"])
                      }
                      aria-label={`Status for ${bug.id}`}
                      className="h-8 px-2.5 bg-canvas border border-line rounded-lg text-xs text-ink-secondary cursor-pointer"
                    >
                      <option value="Open">Open</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Suspected">Suspected</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setExpandedBugId(isExpanded ? null : bug.id)}
                      aria-label={isExpanded ? "Collapse defect" : "Expand defect"}
                      className="p-1.5 text-ink-muted hover:text-ink cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-6 py-5 bg-canvas border-t border-line space-y-5 text-sm">
                    <p className="text-ink-secondary leading-relaxed">{bug.description}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-ink-muted">
                          Steps to Reproduce
                        </div>
                        <ol className="list-decimal list-inside space-y-1 text-xs text-ink-secondary leading-relaxed">
                          {bug.reproductionSteps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-ink-muted">Suggested Fix</div>
                        <p className="text-xs font-mono text-ink-secondary bg-surface border border-line p-3 rounded-lg leading-relaxed">
                          {bug.suggestedFix}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-line text-xs">
                      <div>
                        <span className="text-ink-muted font-medium">Expected Result:</span>{" "}
                        <span className="text-ink-secondary">{bug.expectedResult}</span>
                      </div>
                      <div>
                        <span className="text-ink-muted font-medium">Actual Result:</span>{" "}
                        <span className="text-rose-700 dark:text-rose-300">{bug.actualResult}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
