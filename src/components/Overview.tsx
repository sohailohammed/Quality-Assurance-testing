import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Play,
  Search,
  X,
  Download,
  Cloud,
  ShoppingBag,
  Landmark,
  Wallet,
  GraduationCap,
  Truck,
  HeartPulse,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { TestSession, ActiveTab, IndustryDomain } from "../types";

interface OverviewProps {
  sessions: TestSession[];
  setActiveTab: (tab: ActiveTab) => void;
  onLaunchIndustry: (industry: IndustryDomain) => void;
  onSelectSession: (session: TestSession) => void;
}

const INDUSTRY_SHORTCUTS: Array<{
  label: string;
  industry: IndustryDomain;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { label: "SaaS & Cloud", industry: "Software as a Service (SaaS)", icon: Cloud },
  { label: "E-Commerce", industry: "E-commerce & Retail", icon: ShoppingBag },
  { label: "Banking", industry: "Banking & Financial Services", icon: Landmark },
  { label: "FinTech", industry: "FinTech", icon: Wallet },
  { label: "Education", industry: "Education & E-Learning", icon: GraduationCap },
  { label: "Logistics", industry: "Logistics & Transportation", icon: Truck },
  { label: "Healthcare", industry: "Healthcare & Hospital Management", icon: HeartPulse },
  { label: "Auto-Detect Any", industry: "Auto-Detect", icon: Sparkles },
];

export const Overview: React.FC<OverviewProps> = ({
  sessions,
  setActiveTab,
  onLaunchIndustry,
  onSelectSession,
}) => {
  const [searchQuery, setSearchQuery] = useState("");

  const totalProjects = sessions.length;
  const totalTestCases = sessions.reduce((acc, s) => acc + s.stats.totalTestCases, 0);
  const totalPassed = sessions.reduce((acc, s) => acc + s.stats.passed, 0);
  const totalBugs = sessions.reduce((acc, s) => acc + s.bugs.length, 0);
  const criticalDefects = sessions.reduce(
    (acc, s) => acc + s.bugs.filter((b) => b.severity === "Critical").length,
    0
  );
  const avgPassRate = sessions.length
    ? (sessions.reduce((acc, s) => acc + s.stats.passRate, 0) / sessions.length).toFixed(1)
    : "0.0";
  const industriesCount = new Set(sessions.map((s) => s.industry)).size;

  const chartData = useMemo(
    () =>
      sessions
        .map((s, idx) => ({
          name:
            s.assignment.projectName.length > 14
              ? `${s.assignment.projectName.slice(0, 14)}…`
              : s.assignment.projectName || `Run ${idx + 1}`,
          passRate: s.stats.passRate,
          passed: s.stats.passed,
          failed: s.stats.failed,
        }))
        .reverse(),
    [sessions]
  );

  const moduleBugData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of sessions) {
      for (const b of s.bugs) {
        counts.set(b.module, (counts.get(b.module) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([module, bugs]) => ({ module, bugs }))
      .sort((a, b) => b.bugs - a.bugs)
      .slice(0, 6);
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.assignment.projectName.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.url.toLowerCase().includes(q) ||
        s.industry.toLowerCase().includes(q) ||
        s.assignment.testerName.toLowerCase().includes(q)
    );
  }, [sessions, searchQuery]);

  return (
    <div className="p-6 lg:p-8 space-y-7 max-w-7xl mx-auto">
      {/* Executive Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-line">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight text-balance">
            Universal Multi-Industry QA Hub
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Test any website or web application across SaaS, E-commerce, Banking, Education, Logistics, Healthcare, and custom industries with standardized 18-column Excel reporting.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("reports")}
            className="px-4 py-2.5 bg-surface hover:bg-surface-subtle border border-line text-ink text-sm font-medium rounded-lg flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4 text-accent-ink" />
            Export Reports
          </button>
          <button
            type="button"
            onClick={() => onLaunchIndustry("Auto-Detect")}
            className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-lg flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" />
            Start New Run
          </button>
        </div>
      </div>

      {/* Single-Row KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-surface border border-line rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-line">
        <div className="p-5 sm:p-6 space-y-1">
          <div className="text-xs font-medium text-ink-muted">Active Projects</div>
          <div className="text-3xl font-bold text-ink font-mono tabular-nums">
            {totalProjects}
          </div>
          <div className="text-xs text-ink-muted">
            Across {industriesCount} {industriesCount === 1 ? "industry" : "industries"}
          </div>
        </div>
        <div className="p-5 sm:p-6 space-y-1">
          <div className="text-xs font-medium text-ink-muted">Total Test Cases</div>
          <div className="text-3xl font-bold text-ink font-mono tabular-nums">
            {totalTestCases}
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
            {totalPassed} passed · {avgPassRate}% avg
          </div>
        </div>
        <div className="p-5 sm:p-6 space-y-1">
          <div className="text-xs font-medium text-ink-muted">Confirmed Defects</div>
          <div className="text-3xl font-bold text-ink font-mono tabular-nums">
            {totalBugs}
          </div>
          <div className="text-xs text-ink-muted">Tracked across modules</div>
        </div>
        <div className="p-5 sm:p-6 space-y-1">
          <div className="text-xs font-medium text-ink-muted">Critical Defects</div>
          <div className="text-3xl font-bold text-rose-600 dark:text-rose-400 font-mono tabular-nums">
            {criticalDefects}
          </div>
          <div className="text-xs text-ink-muted">
            {criticalDefects === 0 ? "No blockers open" : "Require immediate action"}
          </div>
        </div>
      </div>

      {/* Universal Industry One-Click Launcher */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Launch Testing for Any Industry</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Select a domain shortcut to start a new test run with tailored discovery defaults
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {INDUSTRY_SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onLaunchIndustry(item.industry)}
                className="group p-3.5 bg-surface hover:bg-accent-soft border border-line hover:border-accent/40 rounded-xl flex flex-col items-start gap-2.5 text-left cursor-pointer"
              >
                <Icon className="w-4 h-4 text-accent-ink shrink-0" />
                <span className="text-xs font-semibold text-ink group-hover:text-accent-ink leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-surface border border-line p-6 rounded-xl space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-ink">Pass Rate Across Runs</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Percentage of verified passing test cases per project
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-accent-ink font-semibold whitespace-nowrap">
              Avg {avgPassRate}%
            </span>
          </div>
          <div className="h-64 w-full">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-ink-muted">
                Run your first project test to display trend data.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tealPassRate" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f766e" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--tp-line)" />
                  <XAxis dataKey="name" stroke="var(--tp-ink-muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--tp-ink-muted)" fontSize={12} domain={[0, 100]} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--tp-surface)",
                      borderColor: "var(--tp-line-strong)",
                      borderRadius: "0.5rem",
                      color: "var(--tp-ink)",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="passRate"
                    name="Pass Rate (%)"
                    stroke="#0f766e"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#tealPassRate)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-surface border border-line p-6 rounded-xl space-y-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Defects by Module</h2>
            <p className="text-xs text-ink-muted mt-0.5">Aggregated live from active bug reports</p>
          </div>
          <div className="h-64 w-full">
            {moduleBugData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-ink-muted">
                No defects reported yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={moduleBugData}
                  layout="vertical"
                  margin={{ top: 5, right: 16, left: 4, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--tp-line)" />
                  <XAxis type="number" allowDecimals={false} stroke="var(--tp-ink-muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    dataKey="module"
                    type="category"
                    stroke="var(--tp-ink-secondary)"
                    fontSize={11}
                    width={118}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--tp-surface)",
                      borderColor: "var(--tp-line-strong)",
                      borderRadius: "0.5rem",
                      color: "var(--tp-ink)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="bugs" name="Defects" fill="#e11d48" radius={[0, 4, 4, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Recent Testing Sessions with live search */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="p-5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Active Projects Across Industries</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Click any project to inspect modules, test cases, and defects
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter projects or industries..."
                aria-label="Filter recent projects"
                className="w-full h-9 pl-9 pr-8 bg-surface-raised border border-line rounded-lg text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear filter"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className="text-xs font-semibold text-accent-ink hover:opacity-80 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="divide-y divide-line">
          {filteredSessions.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-ink-muted">
                {searchQuery
                  ? `No projects match "${searchQuery}".`
                  : "No testing projects have been created yet."}
              </p>
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="px-3.5 py-2 bg-surface-subtle hover:bg-line text-ink text-xs font-medium rounded-lg cursor-pointer"
                >
                  Clear Filter
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onLaunchIndustry("Auto-Detect")}
                  className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Start First Test Run
                </button>
              )}
            </div>
          ) : (
            filteredSessions.map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => {
                  onSelectSession(session);
                  setActiveTab("module-discovery");
                }}
                className="w-full text-left px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-subtle cursor-pointer"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-semibold text-ink truncate">
                    {session.assignment.projectName}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                    <span className="font-mono truncate max-w-xs">{session.url}</span>
                    <span aria-hidden="true">·</span>
                    <span>{session.industry}</span>
                    <span aria-hidden="true">·</span>
                    <span>{session.assignment.testerName}</span>
                  </div>
                </div>
                <div className="flex items-center gap-6 shrink-0 text-xs tabular-nums font-mono">
                  <div className="text-right">
                    <div className="text-ink font-medium">
                      {session.stats.passed}/{session.stats.totalTestCases} passed
                    </div>
                    <div className="text-emerald-700 dark:text-emerald-400">
                      {session.stats.passRate}% pass rate
                    </div>
                  </div>
                  <span
                    className={`font-sans font-semibold ${
                      session.bugs.length > 0
                        ? "text-amber-700 dark:text-amber-400"
                        : "text-emerald-700 dark:text-emerald-400"
                    }`}
                  >
                    {session.bugs.length} {session.bugs.length === 1 ? "defect" : "defects"}
                  </span>
                  <ArrowRight className="w-4 h-4 text-ink-muted" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
