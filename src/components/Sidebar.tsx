import React from "react";
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  Compass,
  FileSpreadsheet,
  CheckSquare,
  Terminal,
  Bug,
  Gauge,
  Eye,
  GitBranch,
  Bot,
  History,
  Download,
  Settings,
  X,
  ShieldCheck,
} from "lucide-react";
import { ActiveTab } from "../types";

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  sessionsCount: number;
  bugsCount: number;
  testCasesCount: number;
  isOpen: boolean;
  onClose: () => void;
}

interface NavGroup {
  title: string;
  items: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  sessionsCount,
  bugsCount,
  testCasesCount,
  isOpen,
  onClose,
}) => {
  const groups: NavGroup[] = [
    {
      title: "Workspace",
      items: [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "auth-testing", label: "Authenticated Testing", icon: ShieldCheck },
        { id: "my-assignments", label: "My Assignments", icon: ClipboardList, count: sessionsCount },
        { id: "new-test", label: "New Project Run", icon: PlusCircle },
      ],
    },
    {
      title: "Test Management",
      items: [
        { id: "module-discovery", label: "Module Discovery", icon: Compass },
        { id: "test-cases", label: "Test Cases", icon: FileSpreadsheet, count: testCasesCount },
        { id: "manual-execution", label: "Manual Execution", icon: CheckSquare },
        { id: "execution", label: "Automation Logs", icon: Terminal },
        { id: "traceability", label: "Traceability", icon: GitBranch },
      ],
    },
    {
      title: "Quality & Analysis",
      items: [
        { id: "bugs", label: "Bug Reports", icon: Bug, count: bugsCount },
        { id: "performance", label: "Performance", icon: Gauge },
        { id: "accessibility", label: "Accessibility", icon: Eye },
        { id: "ai-assistant", label: "AI Assistant", icon: Bot },
      ],
    },
    {
      title: "Exports & System",
      items: [
        { id: "reports", label: "Reports & Excel", icon: Download },
        { id: "history", label: "Test History", icon: History },
        { id: "settings", label: "Settings", icon: Settings },
      ],
    },
  ];

  const handleSelect = (tab: ActiveTab) => {
    setActiveTab(tab);
    onClose();
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-900/45 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-surface border-r border-line flex flex-col shrink-0 select-none transform transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 border-b border-line flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => handleSelect("overview")}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg
              width="30"
              height="30"
              viewBox="0 0 30 30"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="30" height="30" rx="8" fill="var(--tp-accent)" />
              <path
                d="M9 15.5L13 19.5L21 11"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-[16px] font-bold tracking-tight text-ink whitespace-nowrap font-display">
              TestPilot AI
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle lg:hidden cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-semibold text-ink-muted tracking-wide">
                {group.title}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "bg-accent-soft text-accent-ink"
                        : "text-ink-secondary hover:text-ink hover:bg-surface-subtle"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? "text-accent-ink" : "text-ink-muted"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={`text-[11px] font-mono tabular-nums pl-2 ${
                          isActive ? "text-accent-ink font-semibold" : "text-ink-muted"
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer Quick Export Action */}
        <div className="p-3 border-t border-line shrink-0">
          <button
            type="button"
            onClick={() => handleSelect("reports")}
            className="w-full py-2.5 px-3 rounded-lg text-xs font-semibold text-ink bg-surface-subtle hover:bg-line/70 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-accent-ink" />
            Export Master Workbook
          </button>
        </div>
      </aside>
    </>
  );
};
