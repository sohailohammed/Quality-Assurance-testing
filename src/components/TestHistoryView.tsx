import React, { useMemo, useState } from "react";
import { Globe, Search, X, RotateCcw, FileSpreadsheet, Trash2, ArrowUpRight, Loader2 } from "lucide-react";
import { TestSession, ActiveTab } from "../types";

interface TestHistoryViewProps {
  sessions: TestSession[];
  onSelectSession: (session: TestSession) => void;
  onDeleteSession: (sessionId: string) => Promise<void> | void;
  setActiveTab: (tab: ActiveTab) => void;
}

export const TestHistoryView: React.FC<TestHistoryViewProps> = ({
  sessions,
  onSelectSession,
  onDeleteSession,
  setActiveTab,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [industryFilter, setIndustryFilter] = useState("All");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const industries = useMemo(() => {
    const set = new Set<string>(sessions.map((s) => s.industry));
    return ["All", ...Array.from(set).sort()];
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (industryFilter !== "All" && s.industry !== industryFilter) return false;
      if (
        q &&
        !`${s.id} ${s.name} ${s.assignment.projectName} ${s.url} ${s.industry} ${s.assignment.testerName} ${s.mode}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sessions, searchQuery, industryFilter]);

  const handleDownloadExcel = async (session: TestSession) => {
    setErrorMsg("");
    setDownloadingId(session.id);
    try {
      const res = await fetch(`/api/tests/${session.id}/export-excel`);
      if (!res.ok) throw new Error(`Download failed (HTTP ${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `TestPilot_AI_Master_${session.id}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to download Excel workbook.");
    } finally {
      setDownloadingId(null);
    }
  };

  const hasActiveFilters = searchQuery.trim().length > 0 || industryFilter !== "All";

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="border-b border-line pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink tracking-tight">Test Execution History</h2>
          <p className="text-sm text-ink-muted mt-1">
            Browse, reopen, export, or remove previous testing sessions.
          </p>
        </div>
        <span className="text-xs font-mono text-ink-muted tabular-nums">
          {filteredSessions.length} of {sessions.length} sessions
        </span>
      </div>

      {errorMsg && (
        <div className="px-4 py-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by session ID, project name, URL, industry, or tester..."
            aria-label="Search test history"
            className="w-full h-10 pl-9 pr-8 bg-surface border border-line rounded-lg text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear history search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-secondary cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          aria-label="Filter by industry"
          className="h-10 px-3 bg-surface border border-line rounded-lg text-xs text-ink-secondary focus:border-accent focus:outline-none cursor-pointer"
        >
          {industries.map((ind) => (
            <option key={ind} value={ind}>
              {ind === "All" ? "All Industries" : ind}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setIndustryFilter("All");
            }}
            className="h-10 px-3.5 bg-surface-subtle hover:bg-line text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* History List */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="divide-y divide-line">
          {filteredSessions.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-3">
              <p className="text-sm text-ink-muted">
                {sessions.length === 0
                  ? "No testing sessions recorded yet."
                  : "No sessions match your current search or industry filter."}
              </p>
              {sessions.length === 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("new-test")}
                  className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Start First Test Run
                </button>
              )}
            </div>
          ) : (
            filteredSessions.map((session) => (
              <div
                key={session.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-surface-subtle transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-canvas border border-line text-accent-ink flex items-center justify-center shrink-0">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className="font-mono text-accent-ink">{session.id}</span>
                      <span aria-hidden="true" className="text-ink-muted">·</span>
                      <span className="text-ink-muted">{session.industry}</span>
                      <span aria-hidden="true" className="text-ink-muted">·</span>
                      <span className="text-ink-muted">{session.assignment.testerName}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-ink mt-1 truncate">
                      {session.assignment.projectName || session.name}
                    </h4>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted mt-1">
                      <span className="font-mono truncate max-w-xs">{session.url}</span>
                      <span aria-hidden="true" className="text-ink-muted">·</span>
                      <span>{new Date(session.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="text-right tabular-nums">
                    <div className="text-xs font-mono font-semibold text-ink-secondary">
                      {session.stats.passed}/{session.stats.totalTestCases} Passed
                    </div>
                    <div className="text-[11px] font-mono text-ink-muted">
                      <span className="text-emerald-700 dark:text-emerald-400">{session.stats.passRate}%</span>
                      <span aria-hidden="true"> · </span>
                      <span className={session.stats.confirmedBugs > 0 ? "text-amber-700 dark:text-amber-400" : "text-ink-muted"}>
                        {session.stats.confirmedBugs} Bugs
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSession(session);
                        setActiveTab("module-discovery");
                      }}
                      className="h-8 px-3 bg-accent hover:bg-accent-hover text-white text-xs font-medium rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadExcel(session)}
                      disabled={downloadingId === session.id}
                      className="h-8 px-3 bg-canvas hover:bg-surface-subtle border border-line text-ink-secondary text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {downloadingId === session.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-emerald-400" />
                      ) : (
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      )}
                      <span>Excel</span>
                    </button>

                    {confirmDeleteId === session.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteSession(session.id);
                            setConfirmDeleteId(null);
                          }}
                          className="h-8 px-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded-lg cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 px-2 bg-surface-subtle hover:bg-line text-ink-secondary text-xs rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(session.id)}
                        aria-label={`Delete session ${session.id}`}
                        className="h-8 w-8 bg-canvas hover:bg-rose-500/10 border border-line hover:border-rose-500/40 text-ink-muted hover:text-rose-600 dark:text-rose-400 rounded-lg flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
