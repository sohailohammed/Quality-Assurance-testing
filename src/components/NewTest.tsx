import React, { useState } from "react";
import { Play, Globe, Shield, Cpu, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { TestSession, ActiveTab } from "../types";

interface NewTestProps {
  onTestComplete: (session: TestSession) => void;
  setActiveTab: (tab: ActiveTab) => void;
}

export const NewTest: React.FC<NewTestProps> = ({ onTestComplete, setActiveTab }) => {
  const [url, setUrl] = useState("https://");
  const [name, setName] = useState("");
  const [mode, setMode] = useState("Complete Website Testing");
  const [browser, setBrowser] = useState("Chromium (Playwright)");
  const [viewport, setViewport] = useState("1440x900");
  const [maxPages, setMaxPages] = useState(25);
  const [authConfig, setAuthConfig] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");

  const [isRunning, setIsRunning] = useState(false);
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [error, setError] = useState("");

  const stages = [
    "Validating website URL and security permissions...",
    "Initializing isolated Playwright browser session...",
    "Discovering website pages and internal sitemap...",
    "Analyzing DOM structure and interactive elements...",
    "Sending structured metadata to Gemini AI for test scenario synthesis...",
    "Generating functional, UI, UX, and security test cases...",
    "Executing test cases using Playwright automation engine...",
    "Analyzing execution logs, screenshots, and verifying defects...",
    "Generating professional QA testing report...",
  ];

  const handleStartTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || url === "https://" || url.trim() === "") {
      setError("Please enter a valid website URL to test.");
      return;
    }

    setError("");
    setIsRunning(true);
    setCurrentStageIndex(0);

    // Step through UI progression for realism while waiting for backend
    const stageInterval = setInterval(() => {
      setCurrentStageIndex((prev) => {
        if (prev < stages.length - 2) return prev + 1;
        return prev;
      });
    }, 1200);

    try {
      const response = await fetch("/api/tests/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          name: name.trim() || undefined,
          mode,
          browser,
          viewport,
          maxPages,
        }),
      });

      const data = await response.json();
      clearInterval(stageInterval);

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to execute test suite");
      }

      setCurrentStageIndex(stages.length - 1);
      setTimeout(() => {
        setIsRunning(false);
        onTestComplete(data.session);
        setActiveTab("module-discovery");
      }, 1000);
    } catch (err: any) {
      clearInterval(stageInterval);
      setIsRunning(false);
      setError(err.message || "An unexpected error occurred during test execution.");
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-100 tracking-tight">New Autonomous Test Scan</h2>
        <p className="text-sm text-slate-400">
          Configure target parameters and let TestPilot AI independently crawl, test, and analyze your web application.
        </p>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 p-4 rounded-xl flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {isRunning ? (
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl space-y-8 shadow-xl text-center">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center mx-auto shadow-lg">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-slate-100">Autonomous Testing in Progress</h3>
            <p className="text-sm text-indigo-300 font-mono">{stages[currentStageIndex]}</p>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden max-w-md mx-auto">
            <div
              className="bg-indigo-500 h-full transition-all duration-500 rounded-full"
              style={{ width: `${((currentStageIndex + 1) / stages.length) * 100}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 max-w-md mx-auto text-xs text-slate-400">
            <div className="bg-slate-800/50 p-3 rounded-xl">
              <span className="block font-semibold text-slate-200">Browser</span>
              <span>{browser.split(" ")[0]}</span>
            </div>
            <div className="bg-slate-800/50 p-3 rounded-xl">
              <span className="block font-semibold text-slate-200">Viewport</span>
              <span>{viewport}</span>
            </div>
            <div className="bg-slate-800/50 p-3 rounded-xl">
              <span className="block font-semibold text-slate-200">Mode</span>
              <span>{mode.split(" ")[0]}</span>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleStartTest} className="bg-slate-900/80 border border-slate-800/80 p-8 rounded-2xl space-y-6 shadow-sm">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Website URL <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Globe className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                Must be an authorized URL accessible by the testing environment. Localhost and private IP addresses are restricted for security.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                  Session Name (Optional)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Q3 Release Regression Test"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                  Testing Mode
                </label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors"
                >
                  <option>Complete Website Testing</option>
                  <option>Quick Scan (Top Pages)</option>
                  <option>Functional & Form Testing</option>
                  <option>UI / UX & Responsive Testing</option>
                  <option>Accessibility & Compliance (WCAG)</option>
                  <option>Performance & Lighthouse Audit</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                  Browser Engine
                </label>
                <select
                  value={browser}
                  onChange={(e) => setBrowser(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors"
                >
                  <option>Chromium (Playwright)</option>
                  <option>Firefox (Playwright)</option>
                  <option>WebKit (Playwright)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                  Device Viewport
                </label>
                <select
                  value={viewport}
                  onChange={(e) => setViewport(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors"
                >
                  <option>1440x900 (Desktop)</option>
                  <option>1920x1080 (Widescreen)</option>
                  <option>768x1024 (Tablet)</option>
                  <option>375x667 (Mobile iPhone SE)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                  Max Page Limit
                </label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={maxPages}
                  onChange={(e) => setMaxPages(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>

            {/* Authentication Toggle */}
            <div className="pt-2 border-t border-slate-800/80">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={authConfig}
                  onChange={(e) => setAuthConfig(e.target.checked)}
                  className="w-4 h-4 rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm font-medium text-slate-200">
                  Provide Test Account Credentials (Optional)
                </span>
              </label>

              {authConfig && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Test Username / Email</label>
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="tester@example.com"
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Test Password</label>
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end pt-4 border-t border-slate-800/80">
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl shadow-lg shadow-indigo-600/35 transition-all hover:scale-[1.02]"
            >
              <Play className="w-4 h-4 fill-white" />
              Start Autonomous Testing
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
