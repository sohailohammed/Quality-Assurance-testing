import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Search,
  X,
  Save,
  Download,
} from "lucide-react";
import { StandardTestCase18, TestSession } from "../types";

interface ManualExecutionViewProps {
  session: TestSession;
  onSessionUpdated: (updatedSession: TestSession) => void;
}

export const ManualExecutionView: React.FC<ManualExecutionViewProps> = ({
  session,
  onSessionUpdated,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedTitle, setSelectedTitle] = useState<string>(
    session.testCases[0]?.["Test Case Title"] || ""
  );
  const [actualResultInput, setActualResultInput] = useState(
    session.testCases[0]?.["Actual Result"] || ""
  );
  const [commentsInput, setCommentsInput] = useState(session.testCases[0]?.Comments || "");
  const [defectIdInput, setDefectIdInput] = useState(session.testCases[0]?.["Defect ID"] || "None");
  const [retestResultInput, setRetestResultInput] = useState<StandardTestCase18["Retest Result"]>(
    session.testCases[0]?.["Retest Result"] || "NOT REQUIRED"
  );
  const [baClarificationInput, setBaClarificationInput] = useState<
    StandardTestCase18["BA Clarification"]
  >(session.testCases[0]?.["BA Clarification"] || "NO");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(
    null
  );

  // Keep selected test case synced when switching projects
  useEffect(() => {
    const first = session.testCases[0];
    if (first) {
      setSelectedTitle(first["Test Case Title"]);
      setActualResultInput(first["Actual Result"]);
      setCommentsInput(first.Comments);
      setDefectIdInput(first["Defect ID"]);
      setRetestResultInput(first["Retest Result"]);
      setBaClarificationInput(first["BA Clarification"]);
    } else {
      setSelectedTitle("");
    }
    setFeedback(null);
  }, [session.id]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return session.testCases.filter((tc) => {
      const matchesSearch =
        !q ||
        tc["Test Case Title"].toLowerCase().includes(q) ||
        tc["Module Name"].toLowerCase().includes(q) ||
        tc["Module ID"].toLowerCase().includes(q) ||
        tc["Requirement ID"].toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || tc.Status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [session.testCases, searchQuery, statusFilter]);

  const activeTestCase =
    session.testCases.find((t) => t["Test Case Title"] === selectedTitle) ||
    filteredCases[0] ||
    session.testCases[0];

  const selectTestCase = (tc: StandardTestCase18) => {
    setSelectedTitle(tc["Test Case Title"]);
    setActualResultInput(tc["Actual Result"]);
    setCommentsInput(tc.Comments);
    setDefectIdInput(tc["Defect ID"]);
    setRetestResultInput(tc["Retest Result"]);
    setBaClarificationInput(tc["BA Clarification"]);
    setFeedback(null);
  };

  const handleSave = async (newStatus?: StandardTestCase18["Status"]) => {
    if (!activeTestCase) return;
    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/tests/${session.id}/update-test-case`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testCaseTitle: activeTestCase["Test Case Title"],
          status: newStatus || activeTestCase.Status,
          actualResult: actualResultInput,
          comments: commentsInput,
          defectId: defectIdInput || "None",
          retestResult: retestResultInput,
          baClarification: baClarificationInput,
        }),
      });
      const data = await response.json();
      setSaving(false);
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save test execution result.");
      }
      onSessionUpdated(data.session);
      setFeedback({
        kind: "success",
        text: `Saved ${newStatus ? `as ${newStatus}` : "updates"} and synced to Excel export.`,
      });
    } catch (err: unknown) {
      setSaving(false);
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to save test case update.",
      });
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Manual Test Execution</h1>
          <p className="text-sm text-ink-muted mt-1">
            Execute test cases step by step and sync results directly to the 18-column master Excel workbook.
          </p>
        </div>
        <a
          href={`/api/tests/${session.id}/export-excel`}
          className="px-4 py-2 bg-surface-subtle hover:bg-surface-subtle text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Download Updated Excel
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sidebar list with search & filter */}
        <div className="bg-surface border border-line rounded-xl overflow-hidden flex flex-col max-h-[680px]">
          <div className="p-3.5 border-b border-line space-y-2.5 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search test cases..."
                aria-label="Search test cases to execute"
                className="w-full h-9 pl-8 pr-8 bg-canvas border border-line rounded-lg text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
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
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter test cases by status"
              className="w-full h-8 px-2.5 bg-canvas border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer"
            >
              <option value="All">All Statuses ({session.testCases.length})</option>
              <option value="PASS">PASS</option>
              <option value="FAIL">FAIL</option>
              <option value="BLOCKED">BLOCKED</option>
              <option value="IN PROGRESS">IN PROGRESS</option>
              <option value="NOT EXECUTED">NOT EXECUTED</option>
            </select>
          </div>

          <div className="divide-y divide-line overflow-y-auto flex-1">
            {filteredCases.length === 0 ? (
              <div className="p-8 text-center text-xs text-ink-muted">
                No test cases match your search.
              </div>
            ) : (
              filteredCases.map((tc, idx) => {
                const isSelected = activeTestCase?.["Test Case Title"] === tc["Test Case Title"];
                const statusColor =
                  tc.Status === "PASS"
                    ? "text-emerald-700 dark:text-emerald-400"
                    : tc.Status === "FAIL"
                    ? "text-rose-600 dark:text-rose-400"
                    : tc.Status === "BLOCKED"
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-ink-muted";
                return (
                  <button
                    key={`${tc["Module ID"]}-${idx}`}
                    type="button"
                    onClick={() => selectTestCase(tc)}
                    className={`w-full text-left px-4 py-3.5 cursor-pointer space-y-1 ${
                      isSelected ? "bg-accent-soft" : "hover:bg-surface-subtle"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-accent-ink truncate">
                        {tc["Module ID"]} · {tc["Module Name"]}
                      </span>
                      <span className={`font-semibold shrink-0 ${statusColor}`}>{tc.Status}</span>
                    </div>
                    <div className="text-xs font-medium text-ink line-clamp-2">
                      {tc["Test Case Title"]}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Execution Panel */}
        {activeTestCase ? (
          <div className="lg:col-span-2 bg-surface border border-line rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-line">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                  <span className="font-mono text-accent-ink">{activeTestCase["Module ID"]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTestCase["Module Name"]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTestCase["Test Type"]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTestCase.Cycle}</span>
                </div>
                <h2 className="text-xl font-bold text-ink">
                  {activeTestCase["Test Case Title"]}
                </h2>
              </div>
              <span
                className={`text-xs font-mono font-semibold whitespace-nowrap shrink-0 ${
                  activeTestCase.Status === "PASS"
                    ? "text-emerald-700 dark:text-emerald-400"
                    : activeTestCase.Status === "FAIL"
                    ? "text-rose-600 dark:text-rose-400"
                    : activeTestCase.Status === "BLOCKED"
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-ink-secondary"
                }`}
              >
                {activeTestCase.Status}
              </span>
            </div>

            {feedback && (
              <div
                className={`px-4 py-2.5 rounded-lg text-xs font-medium border ${
                  feedback.kind === "success"
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-line text-xs">
              <div>
                <div className="text-ink-muted">Requirement ID</div>
                <div className="font-mono text-accent-ink mt-0.5 tabular-nums">
                  {activeTestCase["Requirement ID"]}
                </div>
              </div>
              <div>
                <div className="text-ink-muted">Priority / Severity</div>
                <div className="font-mono text-ink-secondary mt-0.5">
                  {activeTestCase.Priority} · {activeTestCase.Severity}
                </div>
              </div>
              <div>
                <div className="text-ink-muted">Assigned Tester</div>
                <div className="text-ink-secondary mt-0.5 truncate">
                  {activeTestCase["Assigned Tester"]}
                </div>
              </div>
              <div>
                <div className="text-ink-muted">Last Executed</div>
                <div className="font-mono text-ink-secondary mt-0.5 tabular-nums">
                  {activeTestCase["Execution Date"] || "Not run"}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Actual Result
                </label>
                <textarea
                  rows={3}
                  value={actualResultInput}
                  onChange={(e) => setActualResultInput(e.target.value)}
                  placeholder="Record observed application behavior..."
                  className="w-full bg-canvas border border-line rounded-lg p-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    Defect ID
                  </label>
                  <input
                    type="text"
                    value={defectIdInput}
                    onChange={(e) => setDefectIdInput(e.target.value)}
                    placeholder="None"
                    className="w-full h-9 bg-canvas border border-line rounded-lg px-3 text-xs font-mono text-ink focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    Retest Result
                  </label>
                  <select
                    value={retestResultInput}
                    onChange={(e) =>
                      setRetestResultInput(e.target.value as StandardTestCase18["Retest Result"])
                    }
                    className="w-full h-9 bg-canvas border border-line rounded-lg px-3 text-xs text-ink-secondary focus:border-accent focus:outline-none"
                  >
                    <option value="NOT REQUIRED">NOT REQUIRED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="PASS">PASS</option>
                    <option value="FAIL">FAIL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    BA Clarification
                  </label>
                  <select
                    value={baClarificationInput}
                    onChange={(e) =>
                      setBaClarificationInput(
                        e.target.value as StandardTestCase18["BA Clarification"]
                      )
                    }
                    className="w-full h-9 bg-canvas border border-line rounded-lg px-3 text-xs text-ink-secondary focus:border-accent focus:outline-none"
                  >
                    <option value="NO">NO</option>
                    <option value="YES">YES</option>
                    <option value="PENDING">PENDING</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Comments
                </label>
                <input
                  type="text"
                  value={commentsInput}
                  onChange={(e) => setCommentsInput(e.target.value)}
                  placeholder="Optional execution notes or observations..."
                  className="w-full h-10 bg-canvas border border-line rounded-lg px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
                <button
                  type="button"
                  onClick={() => handleSave()}
                  disabled={saving}
                  className="px-4 py-2 bg-surface-subtle hover:bg-line disabled:opacity-50 text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Notes
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSave("IN PROGRESS")}
                    disabled={saving}
                    className="px-3.5 py-2 bg-surface-subtle hover:bg-line disabled:opacity-50 text-accent-ink text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    In Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave("BLOCKED")}
                    disabled={saving}
                    className="px-3.5 py-2 bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 disabled:opacity-50 text-amber-700 dark:text-amber-300 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Mark Blocked
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave("FAIL")}
                    disabled={saving}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Mark Fail
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave("PASS")}
                    disabled={saving}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Pass
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-2 bg-surface border border-line rounded-xl p-12 text-center text-sm text-ink-muted">
            No test cases exist in this project yet.
          </div>
        )}
      </div>
    </div>
  );
};
