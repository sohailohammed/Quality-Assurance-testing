import React, { useState } from "react";
import { Compass, Globe, CheckCircle2, ChevronRight, Layers, ExternalLink } from "lucide-react";
import { TestSession } from "../types";

interface WebsiteExplorerProps {
  session: TestSession;
}

export const WebsiteExplorer: React.FC<WebsiteExplorerProps> = ({ session }) => {
  const [selectedPage, setSelectedPage] = useState(session.sitemap[0] || { path: "/", title: "Home", interactiveElements: 10, status: 200 });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 tracking-tight">Website Explorer & Sitemap</h2>
          <p className="text-sm text-slate-400">
            Discovered structure and interactive elements for <span className="text-indigo-400 font-mono">{session.url}</span> ({session.industry})
          </p>
        </div>
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-xs font-mono text-slate-300">
          <Globe className="w-4 h-4 text-indigo-400" />
          <span>{session.sitemap.length} Pages Discovered</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sitemap List */}
        <div className="bg-slate-900/80 border border-slate-800/80 rounded-2xl overflow-hidden p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" /> Discovered Sitemap
          </h3>
          <div className="space-y-2">
            {session.sitemap.map((page, idx) => {
              const isSelected = selectedPage.path === page.path;
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedPage(page)}
                  className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between group ${
                    isSelected
                      ? "bg-indigo-600/20 border border-indigo-500/40 text-slate-100"
                      : "bg-slate-950/40 border border-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-900"
                  }`}
                >
                  <div className="truncate">
                    <div className="text-sm font-medium truncate group-hover:text-indigo-300">{page.title}</div>
                    <div className="text-xs font-mono text-slate-500">{page.path}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-emerald-400">
                      {page.status}
                    </span>
                    <ChevronRight className={`w-4 h-4 ${isSelected ? "text-indigo-400" : "text-slate-600"}`} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Page Inspector */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800/80 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <span className="text-xs text-indigo-400 font-mono uppercase tracking-wider">Page Inspector</span>
              <h3 className="text-xl font-bold text-slate-100">{selectedPage.title}</h3>
              <p className="text-xs font-mono text-slate-400 mt-0.5">{session.url}{selectedPage.path}</p>
            </div>
            <a
              href={`${session.url}${selectedPage.path}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl transition-colors"
            >
              <span>Visit URL</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-1">
              <span className="text-xs text-slate-400">Interactive Elements</span>
              <div className="text-2xl font-bold text-slate-100 font-mono">{selectedPage.interactiveElements}</div>
              <span className="text-[11px] text-indigo-400">Buttons, inputs, links</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-1">
              <span className="text-xs text-slate-400">HTTP Status</span>
              <div className="text-2xl font-bold text-emerald-400 font-mono">{selectedPage.status} OK</div>
              <span className="text-[11px] text-slate-500">Verified by crawler</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-1">
              <span className="text-xs text-slate-400">Industry Context</span>
              <div className="text-sm font-bold text-indigo-300 truncate">{session.industry}</div>
              <span className="text-[11px] text-slate-500">Universal QA profile</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
