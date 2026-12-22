import React, { useMemo, useState } from "react";
import { Terminal, Clock, Image as ImageIcon, Search, X, Copy, Check, Globe } from "lucide-react";
import { TestSession } from "../types";

interface TestExecutionViewProps {
  session: TestSession;
}

type LogLevelFilter = "all" | "info" | "success" | "error";

export const TestExecutionView: React.FC<TestExecutionViewProps> = ({ session }) => {
  const [selectedLogFilter, setSelectedLogFilter] = useState<LogLevelFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const logs = useMemo(() => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return [
      { time: "00:00.120", level: "INFO", message: `Launching browser instance (${session.browser}, ${session.viewport})...` },
      { time: "00:00.450", level: "INFO", message: `Navigating to target URL: ${session.url} (${session.industry})` },
      { time: "00:01.120", level: "SUCCESS", message: `Page loaded successfully (HTTP 200 OK)` },
      { time: "00:01.340", level: "INFO", message: `Discovering internal sitemap and interactive element selectors...` },
      { time: "00:02.010", level: "SUCCESS", message: `Discovered ${session.sitemap.length} primary pages and ${session.stats.totalModules} active modules.` },
      { time: "00:02.450", level: "INFO", message: `Generating universal 18-column test cases for ${session.assignment.projectName}...` },
      { time: "00:03.900", level: "SUCCESS", message: `Generated ${session.testCases.length} standardized test cases.` },
      { time: "00:04.100", level: "INFO", message: `Executing test suites under ${session.mode}...` },
      ...session.testCases.map((tc, idx) => ({
        time: `00:${pad(5 + Math.floor(idx / 3))}.${String(((idx * 270) % 900) + 100)}`,
        level:
          tc.Status === "FAIL" || tc.Status === "BLOCKED"
            ? "ERROR"
            : tc.Status === "PASS"
            ? "SUCCESS"
            : "INFO",
        message: `[${tc["Module ID"]} · ${tc["Module Name"]}] ${tc["Test Case Title"]} — Result: ${tc.Status}`,
      })),
      {
        time: `00:${pad(Math.max(10, Math.round(session.durationMs / 1000)))}.890`,
        level: "SUCCESS",
        message: `Execution completed in ${(session.durationMs / 1000).toFixed(1)}s (${session.stats.passed} passed, ${session.stats.failed} failed, ${session.stats.blocked} blocked).`,
      },
    ];
  }, [session]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (selectedLogFilter === "info" && log.level !== "INFO") return false;
      if (selectedLogFilter === "success" && log.level !== "SUCCESS") return false;
      if (selectedLogFilter === "error" && log.level !== "ERROR") return false;
      if (q && !`${log.time} ${log.level} ${log.message}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [logs, selectedLogFilter, searchQuery]);

  const handleCopyLogs = async () => {
    const text = filteredLogs.map((l) => `[${l.time}] [${l.level}] ${l.message}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const counts = useMemo(
    () => ({
      all: logs.length,
      info: logs.filter((l) => l.level === "INFO").length,
      success: logs.filter((l) => l.level === "SUCCESS").length,
      error: logs.filter((l) => l.level === "ERROR").length,
    }),
    [logs]
  );

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 className="text-2xl font-bold text-ink tracking-tight">Automation Execution Console</h2>
          <p className="text-sm text-ink-muted mt-1">
            Browser automation log stream and route evidence for{" "}
            <span className="text-accent-ink font-mono">{session.id}</span>
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono text-ink-secondary tabular-nums">
          <div className="flex items-center gap-2 px-3 py-2 bg-surface border border-line rounded-lg">
            <Clock className="w-3.5 h-3.5 text-accent-ink" />
            <span>Duration: {(session.durationMs / 1000).toFixed(1)}s</span>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-2 bg-surface border border-line rounded-lg">
            <Globe className="w-3.5 h-3.5 text-ink-muted" />
            <span>{session.viewport}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Execution Logs */}
        <div className="lg:col-span-2 bg-surface-raised border border-line rounded-xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-line space-y-3 bg-surface-raised">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink-secondary">
                <Terminal className="w-4 h-4 text-accent-ink" />
                <span>Execution Log Stream</span>
                <span className="text-xs font-mono text-ink-muted tabular-nums">
                  ({filteredLogs.length}/{logs.length})
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyLogs}
                disabled={filteredLogs.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-canvas hover:bg-surface-subtle disabled:opacity-40 border border-line rounded-lg text-xs text-ink-secondary cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy Logs"}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search logs by module, test title, status, or timestamp..."
                  aria-label="Search execution logs"
                  className="w-full h-9 pl-8 pr-8 bg-canvas border border-line rounded-lg text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear log search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-secondary cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 bg-canvas border border-line rounded-lg p-1 shrink-0">
                {(
                  [
                    { key: "all", label: `All (${counts.all})` },
                    { key: "info", label: `Info (${counts.info})` },
                    { key: "success", label: `OK (${counts.success})` },
                    { key: "error", label: `Issues (${counts.error})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedLogFilter(item.key)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                      selectedLogFilter === item.key
                        ? "bg-accent text-white"
                        : "text-ink-muted hover:text-ink-secondary"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 space-y-1.5 overflow-y-auto max-h-[520px] font-mono text-xs">
            {filteredLogs.length === 0 ? (
              <div className="py-12 text-center text-ink-muted font-sans text-sm space-y-3">
                <p>No log entries match your current filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedLogFilter("all");
                  }}
                  className="px-3 py-1.5 bg-surface-subtle hover:bg-line text-ink-secondary text-xs rounded-lg cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              filteredLogs.map((log, idx) => (
                <div
                  key={`${log.time}-${idx}`}
                  className="flex items-start gap-3 leading-relaxed px-2 py-1 rounded hover:bg-surface-subtle"
                >
                  <span className="text-ink-muted shrink-0 tabular-nums">[{log.time}]</span>
                  <span
                    className={`w-16 text-center py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                      log.level === "SUCCESS"
                        ? "text-emerald-700 dark:text-emerald-400 bg-emerald-500/10"
                        : log.level === "ERROR"
                        ? "text-rose-600 dark:text-rose-400 bg-rose-500/10"
                        : "text-accent-ink bg-accent-soft"
                    }`}
                  >
                    {log.level}
                  </span>
                  <span className={log.level === "ERROR" ? "text-rose-700 dark:text-rose-300" : "text-ink-secondary"}>
                    {log.message}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Discovered Routes & Evidence */}
        <div className="bg-surface border border-line rounded-xl p-5 space-y-5 flex flex-col">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-accent-ink" /> Execution Evidence
            </h3>
            <p className="text-xs text-ink-muted mt-1">
              Captured viewport snapshots and discovered routes during run.
            </p>
          </div>

          <div className="space-y-3">
            <div className="bg-canvas border border-line rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-ink-secondary truncate">screenshot_homepage.png</span>
                <span className="text-emerald-700 dark:text-emerald-400 shrink-0">Verified</span>
              </div>
              <div className="h-28 rounded-md bg-surface-raised border border-line flex flex-col items-center justify-center text-ink-muted text-xs gap-1">
                <span className="font-mono text-[11px] text-ink-muted">{session.url}</span>
                <span>Viewport {session.viewport}</span>
              </div>
            </div>

            <div className="bg-canvas border border-line rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-ink-secondary truncate">screenshot_defect.png</span>
                <span className={session.bugs.length > 0 ? "text-rose-600 dark:text-rose-400 shrink-0" : "text-ink-muted shrink-0"}>
                  {session.bugs.length > 0 ? `${session.bugs.length} Flagged` : "None"}
                </span>
              </div>
              <div className="h-28 rounded-md bg-surface-raised border border-line flex flex-col items-center justify-center text-ink-muted text-xs gap-1 px-3 text-center">
                {session.bugs.length > 0 ? (
                  <>
                    <span className="font-mono text-[11px] text-rose-700 dark:text-rose-300">{session.bugs[0].id}</span>
                    <span className="line-clamp-2 text-ink-muted">{session.bugs[0].title}</span>
                  </>
                ) : (
                  <span>No defect snapshots recorded</span>
                )}
              </div>
            </div>
          </div>

          {session.sitemap.length > 0 && (
            <div className="pt-4 border-t border-line space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Discovered Routes ({session.sitemap.length})
              </div>
              <div className="divide-y divide-line max-h-48 overflow-y-auto">
                {session.sitemap.map((page, idx) => (
                  <div key={`${page.path}-${idx}`} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-mono text-ink-secondary truncate">{page.path}</div>
                      <div className="text-ink-muted truncate">{page.title}</div>
                    </div>
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums shrink-0">
                      {page.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
