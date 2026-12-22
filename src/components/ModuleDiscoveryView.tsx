import React, { useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, Layers, ArrowRight, Search, X } from "lucide-react";
import { TestSession, ActiveTab } from "../types";

interface ModuleDiscoveryViewProps {
  session: TestSession;
  setActiveTab: (tab: ActiveTab) => void;
  onJumpToModule: (moduleName: string) => void;
}

export const ModuleDiscoveryView: React.FC<ModuleDiscoveryViewProps> = ({
  session,
  setActiveTab,
  onJumpToModule,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const discovery = session.moduleDiscovery;

  const filterList = (list: string[]) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => item.toLowerCase().includes(q));
  };

  const found = useMemo(() => filterList(discovery.assignedAndFound), [discovery, searchQuery]);
  const missing = useMemo(() => filterList(discovery.assignedButNotFound), [discovery, searchQuery]);
  const unassigned = useMemo(
    () => filterList(discovery.discoveredButNotAssigned),
    [discovery, searchQuery]
  );

  const countTestCasesForModule = (modName: string) =>
    session.testCases.filter((tc) => tc["Module Name"] === modName).length;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Module Discovery Inventory</h1>
          <p className="text-sm text-ink-muted mt-1">
            Comparing assigned scope against discovered website modules for{" "}
            <span className="font-mono text-ink-secondary">{session.url}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab("test-cases")}
          className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          View All Test Cases
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Live Search */}
      <div className="bg-surface border border-line p-3.5 rounded-xl flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search discovered or assigned modules..."
            aria-label="Search modules"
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
        <span className="text-xs font-mono tabular-nums text-ink-muted">
          {found.length + missing.length + unassigned.length} modules shown
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Assigned & Found */}
        <div className="bg-surface border border-line rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <h2 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Assigned &amp; Found
            </h2>
            <span className="text-xs font-mono tabular-nums text-ink-muted">{found.length}</span>
          </div>
          <div className="divide-y divide-line">
            {found.length === 0 ? (
              <div className="p-6 text-center text-xs text-ink-muted">No matching modules.</div>
            ) : (
              found.map((mod) => {
                const count = countTestCasesForModule(mod);
                return (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => onJumpToModule(mod)}
                    className="w-full px-5 py-3.5 text-left hover:bg-surface-subtle flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="text-sm font-medium text-ink-secondary truncate">{mod}</span>
                    <span className="text-[11px] font-mono tabular-nums text-ink-muted whitespace-nowrap">
                      {count} {count === 1 ? "case" : "cases"}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Assigned But Not Found */}
        <div className="bg-surface border border-line rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <h2 className="text-sm font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Assigned Not Found
            </h2>
            <span className="text-xs font-mono tabular-nums text-ink-muted">{missing.length}</span>
          </div>
          <div className="divide-y divide-line">
            {missing.length === 0 ? (
              <div className="p-6 text-center text-xs text-ink-muted">
                {searchQuery ? "No matching modules." : "Every assigned module was located."}
              </div>
            ) : (
              missing.map((mod) => (
                <div key={mod} className="px-5 py-3.5 text-sm font-medium text-ink-secondary">
                  {mod}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Discovered Unassigned */}
        <div className="bg-surface border border-line rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <h2 className="text-sm font-semibold text-accent-ink flex items-center gap-2">
              <Layers className="w-4 h-4" />
              Discovered (Unassigned)
            </h2>
            <span className="text-xs font-mono tabular-nums text-ink-muted">{unassigned.length}</span>
          </div>
          <div className="divide-y divide-line">
            {unassigned.length === 0 ? (
              <div className="p-6 text-center text-xs text-ink-muted">No unassigned modules found.</div>
            ) : (
              unassigned.map((mod) => (
                <div
                  key={mod}
                  className="px-5 py-3.5 flex items-center justify-between gap-2 text-sm text-ink-secondary"
                >
                  <span className="truncate">{mod}</span>
                  <span className="text-[11px] text-ink-muted whitespace-nowrap">Out of scope</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
