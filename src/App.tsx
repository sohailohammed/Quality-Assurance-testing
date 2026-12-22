import React, { useState, useEffect, useRef, useMemo } from "react";
import { Sidebar } from "./components/Sidebar";
import { Overview } from "./components/Overview";
import { MyAssignmentsView } from "./components/MyAssignmentsView";
import { ConfigureAssignmentView } from "./components/ConfigureAssignmentView";
import { ModuleDiscoveryView } from "./components/ModuleDiscoveryView";
import { TestCasesView } from "./components/TestCasesView";
import { ManualExecutionView } from "./components/ManualExecutionView";
import { TestExecutionView } from "./components/TestExecutionView";
import { BugReportsView } from "./components/BugReportsView";
import { PerformanceAnalysisView } from "./components/PerformanceAnalysisView";
import { AccessibilityAnalysisView } from "./components/AccessibilityAnalysisView";
import { TraceabilityView } from "./components/TraceabilityView";
import { AiAssistantView } from "./components/AiAssistantView";
import { TestHistoryView } from "./components/TestHistoryView";
import { ReportsView } from "./components/ReportsView";
import { SettingsView } from "./components/SettingsView";
import { AuthTestingView } from "./components/AuthTestingView";
import { TestSession, ActiveTab, IndustryDomain } from "./types";
import {
  Loader2,
  Search,
  X,
  Menu,
  Plus,
  Bug,
  FileSpreadsheet,
  Globe,
  GitBranch,
  ChevronRight,
  Sun,
  Moon,
  Keyboard,
  CheckSquare,
  Download,
  Bot,
  Play,
  ShieldCheck,
} from "lucide-react";

const TAB_LABELS: Record<ActiveTab, string> = {
  overview: "Overview",
  "my-assignments": "My Assignments",
  "new-test": "New Project Run",
  "module-discovery": "Module Discovery",
  "test-cases": "Test Cases",
  "manual-execution": "Manual Execution",
  execution: "Automation Logs",
  bugs: "Bug Reports",
  performance: "Performance Analysis",
  accessibility: "Accessibility Analysis",
  traceability: "Requirements Traceability",
  "ai-assistant": "AI Testing Assistant",
  history: "Test History",
  reports: "Reports & Excel",
  settings: "Settings",
  "auth-testing": "Authenticated Testing",
};

const QUICK_SHORTCUTS: Array<{
  tab: ActiveTab;
  label: string;
  hotkey: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { tab: "auth-testing", label: "Auth Testing", hotkey: "Shift+L", icon: ShieldCheck },
  { tab: "new-test", label: "New Run", hotkey: "Shift+N", icon: Play },
  { tab: "test-cases", label: "Test Cases", hotkey: "Shift+T", icon: FileSpreadsheet },
  { tab: "manual-execution", label: "Manual Run", hotkey: "Shift+M", icon: CheckSquare },
  { tab: "bugs", label: "Bug Tracker", hotkey: "Shift+B", icon: Bug },
  { tab: "reports", label: "Excel Export", hotkey: "Shift+R", icon: Download },
  { tab: "ai-assistant", label: "AI Assistant", hotkey: "Shift+A", icon: Bot },
];

interface SearchResult {
  id: string;
  type: "Session" | "Test Case" | "Bug" | "Requirement";
  title: string;
  subtitle: string;
  tab: ActiveTab;
  session: TestSession;
  moduleFilter?: string;
}

const EMPTY_SESSION: TestSession = {
  id: "none",
  url: "https://example.com",
  name: "No Active Project",
  industry: "Auto-Detect",
  applicationType: "Web Application",
  mode: "Complete Website Testing",
  browser: "Chromium (Playwright)",
  viewport: "1440x900",
  status: "completed",
  createdAt: new Date().toISOString(),
  durationMs: 0,
  assignment: {
    testerName: "Unassigned",
    projectName: "No Active Project",
    industry: "Auto-Detect",
    applicationType: "Web Application",
    projectDescription: "Create a new project run to start testing any website or application.",
    testingEnvironment: "Staging",
    assignedModules: [],
    assignedTasks: [],
    testingScope: "Standard",
    testingType: "Functional Testing",
    testingCycle: "Cycle 1",
    specialInstructions: "",
    priority: "P2",
    deadline: new Date().toISOString().split("T")[0],
  },
  requirements: [],
  moduleDiscovery: { assignedAndFound: [], assignedButNotFound: [], discoveredButNotAssigned: [] },
  stats: {
    totalModules: 0,
    totalRequirements: 0,
    totalTestCases: 0,
    passed: 0,
    failed: 0,
    blocked: 0,
    pending: 0,
    confirmedBugs: 0,
    criticalDefects: 0,
    passRate: 0,
    testCoverage: 0,
  },
  sitemap: [],
  testCases: [],
  moduleSummary: [],
  requirementsTraceability: [],
  bugs: [],
  performance: { fcp: 0, lcp: 0, tbt: 0, cls: 0, speedIndex: 0, score: 0 },
  accessibility: { violationsCount: 0, passedChecks: 0, wcagLevel: "WCAG 2.1 AA", violations: [] },
};

const THEME_STORAGE_KEY = "testpilot_ai_theme_v1";

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [sessions, setSessions] = useState<TestSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<TestSession | null>(null);
  const [moduleJumpFilter, setModuleJumpFilter] = useState<string>("All");
  const [launchIndustry, setLaunchIndustry] = useState<IndustryDomain | undefined>(undefined);
  const [newTestKey, setNewTestKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === "dark";
    } catch {
      return false;
    }
  });

  // Global search state
  const [globalQuery, setGlobalQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  const loadSessions = () => {
    setIsLoading(true);
    setLoadError("");
    fetch("/api/tests")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data.success && Array.isArray(data.sessions)) {
          setSessions(data.sessions);
          setSelectedSession(data.sessions[0] || null);
        }
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load sessions:", err);
        setLoadError("Unable to load testing projects from the server.");
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadSessions();
  }, []);

  // Global click-outside & real keyboard shortcuts
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if (e.key === "Escape") {
        setSearchFocused(false);
        setShortcutsOpen(false);
        searchInputRef.current?.blur();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
        return;
      }

      if (isTyping) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
        return;
      }

      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key === "n") {
          e.preventDefault();
          openNewRunWithIndustry(undefined);
        } else if (key === "t") {
          e.preventDefault();
          setActiveTab("test-cases");
        } else if (key === "m") {
          e.preventDefault();
          setActiveTab("manual-execution");
        } else if (key === "b") {
          e.preventDefault();
          setActiveTab("bugs");
        } else if (key === "r") {
          e.preventDefault();
          setActiveTab("reports");
        } else if (key === "a") {
          e.preventDefault();
          setActiveTab("ai-assistant");
        } else if (key === "o") {
          e.preventDefault();
          setActiveTab("overview");
        } else if (key === "l") {
          e.preventDefault();
          setActiveTab("auth-testing");
        }
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const openNewRunWithIndustry = (industry?: IndustryDomain) => {
    setLaunchIndustry(industry);
    setNewTestKey((k) => k + 1);
    setActiveTab("new-test");
  };

  const handleNewTestComplete = (newSession: TestSession) => {
    setSessions((prev) => [newSession, ...prev]);
    setSelectedSession(newSession);
    setModuleJumpFilter("All");
  };

  const handleSessionUpdated = (updatedSession: TestSession) => {
    setSelectedSession(updatedSession);
    setSessions((prev) => prev.map((s) => (s.id === updatedSession.id ? updatedSession : s)));
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/tests/${sessionId}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.success) {
        setSessions(data.sessions);
        if (selectedSession?.id === sessionId) {
          setSelectedSession(data.sessions[0] || null);
        }
      }
    } catch (err) {
      console.error("Failed to delete session:", err);
    }
  };

  const handleJumpToModule = (moduleName: string) => {
    setModuleJumpFilter(moduleName);
    setActiveTab("test-cases");
  };

  const activeSession = selectedSession || sessions[0] || EMPTY_SESSION;

  // Live global search across all sessions, test cases, bugs, and requirements
  const searchResults = useMemo<SearchResult[]>(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results: SearchResult[] = [];

    for (const s of sessions) {
      if (
        s.assignment.projectName.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.url.toLowerCase().includes(q) ||
        s.industry.toLowerCase().includes(q) ||
        s.assignment.testerName.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
      ) {
        results.push({
          id: `s-${s.id}`,
          type: "Session",
          title: s.assignment.projectName,
          subtitle: `${s.industry} · ${s.url}`,
          tab: "module-discovery",
          session: s,
        });
      }

      for (const tc of s.testCases) {
        if (
          tc["Test Case Title"].toLowerCase().includes(q) ||
          tc["Module Name"].toLowerCase().includes(q) ||
          tc["Module ID"].toLowerCase().includes(q) ||
          tc["Requirement ID"].toLowerCase().includes(q) ||
          tc["Test Type"].toLowerCase().includes(q) ||
          tc.Status.toLowerCase().includes(q)
        ) {
          results.push({
            id: `tc-${s.id}-${tc["Module ID"]}-${tc["Test Case Title"]}`,
            type: "Test Case",
            title: tc["Test Case Title"],
            subtitle: `${tc["Module ID"]} · ${tc["Module Name"]} · ${tc.Status}`,
            tab: "test-cases",
            session: s,
            moduleFilter: tc["Module Name"],
          });
        }
      }

      for (const bug of s.bugs) {
        if (
          bug.title.toLowerCase().includes(q) ||
          bug.id.toLowerCase().includes(q) ||
          bug.module.toLowerCase().includes(q) ||
          bug.description.toLowerCase().includes(q)
        ) {
          results.push({
            id: `bug-${s.id}-${bug.id}`,
            type: "Bug",
            title: `${bug.id}: ${bug.title}`,
            subtitle: `${bug.module} · ${bug.severity} · ${bug.status}`,
            tab: "bugs",
            session: s,
          });
        }
      }

      for (const req of s.requirementsTraceability) {
        if (
          req.requirementId.toLowerCase().includes(q) ||
          req.description.toLowerCase().includes(q) ||
          req.assignedModule.toLowerCase().includes(q)
        ) {
          results.push({
            id: `req-${s.id}-${req.requirementId}`,
            type: "Requirement",
            title: `${req.requirementId}: ${req.description}`,
            subtitle: `${req.assignedModule} · ${req.coverageStatus}`,
            tab: "traceability",
            session: s,
          });
        }
      }
    }

    return results.slice(0, 12);
  }, [globalQuery, sessions]);

  const handleSelectSearchResult = (result: SearchResult) => {
    setSelectedSession(result.session);
    if (result.moduleFilter) {
      setModuleJumpFilter(result.moduleFilter);
    } else {
      setModuleJumpFilter("All");
    }
    setActiveTab(result.tab);
    setSearchFocused(false);
    setGlobalQuery("");
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen bg-canvas items-center justify-center text-ink">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-accent" />
          <p className="text-sm font-medium text-ink-muted">Loading TestPilot AI workspace...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex h-screen w-screen bg-canvas items-center justify-center text-ink p-6">
        <div className="bg-surface border border-line rounded-xl p-8 max-w-md text-center space-y-4">
          <p className="text-base font-semibold text-ink">Connection Error</p>
          <p className="text-sm text-ink-muted">{loadError}</p>
          <button
            type="button"
            onClick={loadSessions}
            className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-canvas text-ink font-sans">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab !== "test-cases") setModuleJumpFilter("All");
          if (tab === "new-test") {
            openNewRunWithIndustry(undefined);
            return;
          }
          setActiveTab(tab);
        }}
        sessionsCount={sessions.length}
        bugsCount={activeSession.bugs.length}
        testCasesCount={activeSession.testCases.length}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Workspace Header — Universal & Industry-Agnostic */}
        <header className="h-16 px-4 sm:px-6 border-b border-line bg-surface flex items-center justify-between gap-4 shrink-0 z-20">
          {/* Left: Mobile menu + clean universal breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-ink-muted hidden sm:inline whitespace-nowrap">
                Universal QA
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-ink-muted hidden sm:inline shrink-0" />
              <span className="font-semibold text-ink whitespace-nowrap truncate">
                {TAB_LABELS[activeTab]}
              </span>
            </div>
          </div>

          {/* Center: Global Search with visible shortcut badge */}
          <div ref={searchBoxRef} className="relative flex-1 max-w-md hidden md:block">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={globalQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setGlobalQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search projects, test cases, bugs, requirements..."
              aria-label="Global search"
              className="w-full h-9 pl-9 pr-16 bg-surface-raised border border-line rounded-lg text-[13px] text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            {globalQuery ? (
              <button
                type="button"
                onClick={() => setGlobalQuery("")}
                aria-label="Clear global search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono text-ink-muted bg-surface border border-line rounded">
                Ctrl K
              </kbd>
            )}

            {searchFocused && globalQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-2 bg-surface border border-line-strong rounded-xl shadow-xl overflow-hidden z-50 max-h-96 overflow-y-auto">
                {searchResults.length === 0 ? (
                  <div className="p-4 text-center text-xs text-ink-muted">
                    No matches found for &ldquo;{globalQuery}&rdquo;.
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {searchResults.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => handleSelectSearchResult(res)}
                        className="w-full px-4 py-3 text-left hover:bg-surface-subtle flex items-center gap-3 cursor-pointer"
                      >
                        <div className="w-7 h-7 rounded-md bg-surface-subtle text-ink flex items-center justify-center shrink-0">
                          {res.type === "Session" && <Globe className="w-3.5 h-3.5 text-accent-ink" />}
                          {res.type === "Test Case" && <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                          {res.type === "Bug" && <Bug className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />}
                          {res.type === "Requirement" && <GitBranch className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium text-ink truncate">{res.title}</div>
                          <div className="text-[11px] text-ink-muted truncate mt-0.5">
                            {res.type} · {res.subtitle}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Project Selector, Theme Switch, Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            {sessions.length > 0 && (
              <select
                value={activeSession.id}
                onChange={(e) => {
                  const found = sessions.find((s) => s.id === e.target.value);
                  if (found) {
                    setSelectedSession(found);
                    setModuleJumpFilter("All");
                  }
                }}
                aria-label="Active testing project"
                className="hidden xl:block h-9 px-3 bg-surface-raised border border-line rounded-lg text-xs text-ink max-w-[200px] truncate cursor-pointer"
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.assignment.projectName}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="h-9 w-9 rounded-lg border border-line bg-surface-raised hover:bg-surface-subtle text-ink-secondary flex items-center justify-center cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => openNewRunWithIndustry(undefined)}
              className="h-9 px-3.5 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Test Run</span>
            </button>
          </div>
        </header>

        {/* Always-Visible On-Screen Quick Shortcuts Bar */}
        <div className="px-4 sm:px-6 py-2 bg-surface-raised border-b border-line flex items-center justify-between gap-3 overflow-x-auto shrink-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-semibold text-ink-muted mr-1.5 whitespace-nowrap">
              Quick Shortcuts:
            </span>
            {QUICK_SHORTCUTS.map((sc) => {
              const Icon = sc.icon;
              const isActive = activeTab === sc.tab;
              return (
                <button
                  key={sc.tab}
                  type="button"
                  onClick={() => {
                    if (sc.tab === "new-test") {
                      openNewRunWithIndustry(undefined);
                    } else {
                      setActiveTab(sc.tab);
                    }
                  }}
                  className={`h-7 px-2.5 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer border ${
                    isActive
                      ? "bg-accent-soft border-accent/30 text-accent-ink"
                      : "bg-surface border-line text-ink-secondary hover:text-ink hover:border-line-strong"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{sc.label}</span>
                  <kbd className="hidden lg:inline text-[10px] font-mono text-ink-muted ml-0.5">
                    {sc.hotkey.replace("Shift+", "⇧")}
                  </kbd>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="h-7 px-2.5 rounded-md text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-subtle flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">All Shortcuts</span>
            <kbd className="text-[10px] font-mono border border-line bg-surface rounded px-1">?</kbd>
          </button>
        </div>

        {/* Main Content Viewport */}
        <main className="flex-1 overflow-y-auto">
          {activeTab === "overview" && (
            <Overview
              sessions={sessions}
              setActiveTab={setActiveTab}
              onLaunchIndustry={openNewRunWithIndustry}
              onSelectSession={(s) => {
                setSelectedSession(s);
                setModuleJumpFilter("All");
              }}
            />
          )}
          {activeTab === "auth-testing" && (
            <AuthTestingView
              onProjectSynced={handleNewTestComplete}
              setActiveTab={setActiveTab}
            />
          )}
          {activeTab === "my-assignments" && (
            <MyAssignmentsView
              sessions={sessions}
              setActiveTab={setActiveTab}
              onSelectSession={(s) => {
                setSelectedSession(s);
                setModuleJumpFilter("All");
              }}
            />
          )}
          {activeTab === "new-test" && (
            <ConfigureAssignmentView
              key={newTestKey}
              initialIndustry={launchIndustry}
              onTestComplete={handleNewTestComplete}
              setActiveTab={setActiveTab}
            />
          )}
          {activeTab === "module-discovery" && (
            <ModuleDiscoveryView
              session={activeSession}
              setActiveTab={setActiveTab}
              onJumpToModule={handleJumpToModule}
            />
          )}
          {activeTab === "test-cases" && (
            <TestCasesView
              session={activeSession}
              initialModuleFilter={moduleJumpFilter}
              setActiveTab={setActiveTab}
            />
          )}
          {activeTab === "manual-execution" && (
            <ManualExecutionView session={activeSession} onSessionUpdated={handleSessionUpdated} />
          )}
          {activeTab === "execution" && <TestExecutionView session={activeSession} />}
          {activeTab === "bugs" && (
            <BugReportsView session={activeSession} onSessionUpdated={handleSessionUpdated} />
          )}
          {activeTab === "performance" && <PerformanceAnalysisView session={activeSession} />}
          {activeTab === "accessibility" && <AccessibilityAnalysisView session={activeSession} />}
          {activeTab === "traceability" && <TraceabilityView session={activeSession} />}
          {activeTab === "ai-assistant" && <AiAssistantView session={activeSession} />}
          {activeTab === "history" && (
            <TestHistoryView
              sessions={sessions}
              onSelectSession={(s) => {
                setSelectedSession(s);
                setModuleJumpFilter("All");
              }}
              onDeleteSession={handleDeleteSession}
              setActiveTab={setActiveTab}
            />
          )}
          {activeTab === "reports" && <ReportsView session={activeSession} />}
          {activeTab === "settings" && <SettingsView />}
        </main>
      </div>

      {/* Keyboard Shortcuts Overlay Modal */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShortcutsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-title"
        >
          <div
            className="bg-surface border border-line-strong rounded-xl shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-accent-ink" />
                <h2 id="shortcuts-title" className="text-base font-bold text-ink">
                  Keyboard Shortcuts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label="Close shortcuts"
                className="p-1 text-ink-muted hover:text-ink rounded-lg hover:bg-surface-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 divide-y divide-line text-xs">
              {[
                { label: "Focus Global Search", keys: "Ctrl+K / /" },
                { label: "Go to Overview", keys: "Shift+O" },
                { label: "Open Authenticated Testing", keys: "Shift+L" },
                { label: "Start New Project Run", keys: "Shift+N" },
                { label: "Open Test Cases Table", keys: "Shift+T" },
                { label: "Open Manual Execution", keys: "Shift+M" },
                { label: "Open Bug Reports", keys: "Shift+B" },
                { label: "Open Reports & Excel", keys: "Shift+R" },
                { label: "Open AI Assistant", keys: "Shift+A" },
                { label: "Toggle Shortcuts Help", keys: "?" },
                { label: "Close Modal or Search", keys: "Esc" },
              ].map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between">
                  <span className="text-ink-secondary">{row.label}</span>
                  <kbd className="font-mono text-[11px] bg-surface-subtle border border-line px-2 py-0.5 rounded text-ink">
                    {row.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
